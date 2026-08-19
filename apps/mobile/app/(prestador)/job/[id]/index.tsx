import { useEffect, useState } from "react";
import { Linking, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {
  getOrderForRequest,
  getServiceRequest,
  providerMarkComplete,
  scheduleOrder,
  uploadRequestPhoto,
  type ServiceOrder,
  type ServiceRequest,
} from "@/lib/api";
import {
  AlertPopup,
  BackHeader,
  Card,
  Loader,
  PrimaryButton,
  Screen,
  StatusLabel,
  Subtitle,
  Title,
} from "@/components/ui";
import { PhotoGallery, PhotoPickerRow } from "@/components/photos";
import { ReviewForm } from "@/components/review-form";
import { ScheduleSheet } from "@/components/schedule-sheet";
import { longDateTimeLabel } from "@/lib/datetime";
import { friendlyErrorMessage } from "@/lib/errors";
import { useUnreadForRequest } from "@/lib/unread";
import { brl, colors, fonts, paymentStatusLabel, paymentStatusTone, requestStatusLabel, spacing } from "@/lib/theme";

/** B5 — Job em execução */
export default function JobDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [req, setReq] = useState<ServiceRequest | null>(null);
  const [order, setOrder] = useState<ServiceOrder | null>(null);
  const [busy, setBusy] = useState(false);
  const [beforeLocal, setBeforeLocal] = useState<string[]>([]);
  const [afterLocal, setAfterLocal] = useState<string[]>([]);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduling, setScheduling] = useState(false);
  const [alert, setAlert] = useState<{ title: string; message: string } | null>(null);
  const unread = useUnreadForRequest(id);

  const reload = async () => {
    setReq(await getServiceRequest(id));
    try {
      setOrder(await getOrderForRequest(id));
    } catch {
      setOrder(null);
    }
  };

  useEffect(() => {
    reload().catch((e) =>
      setAlert({ title: "Erro", message: e instanceof Error ? e.message : "Falha" })
    );
  }, [id]);

  if (!req) return <Loader />;

  const paid = order?.payment_status === "PAID";
  const awaitingClient = paid && req.status === "IN_PROGRESS";
  const done = req.status === "DONE";
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(req.address_text)}`;

  const saveSchedule = async (isoDate: string | null) => {
    if (!order) return;
    setScheduling(true);
    try {
      const updated = await scheduleOrder(order.id, isoDate);
      setOrder(updated);
      setScheduleOpen(false);
      setAlert({
        title: isoDate ? "Horário combinado" : "Agendamento removido",
        message: isoDate
          ? `Você marcou para ${longDateTimeLabel(isoDate)}. O cliente vê isso no pedido.`
          : "O job voltou a ficar sem data definida.",
      });
    } catch (e) {
      setAlert({
        title: "Não foi possível agendar",
        message: friendlyErrorMessage(e),
      });
    } finally {
      setScheduling(false);
    }
  };

  const onMarkDone = async () => {
    setBusy(true);
    try {
      for (const uri of beforeLocal) {
        await uploadRequestPhoto(id, uri, "BEFORE");
      }
      for (const uri of afterLocal) {
        await uploadRequestPhoto(id, uri, "AFTER");
      }
      setBeforeLocal([]);
      setAfterLocal([]);
      const updated = await providerMarkComplete(id);
      setReq(updated);
      await reload();
      setAlert({
        title: "Sinalizado",
        message:
          "Você marcou o serviço como executado. O valor só cai na carteira quando o cliente confirmar.",
      });
    } catch (e) {
      setAlert({
        title: "Não foi possível",
        message: e instanceof Error ? e.message : "Falha",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll>
      <BackHeader onBack={() => (router.canGoBack() ? router.back() : router.replace("/(prestador)/jobs"))} />
      <Title>{req.title || req.category_name || "Job"}</Title>
      <Subtitle>
        {req.city_name} · {requestStatusLabel(req.status)}
      </Subtitle>

      {paid ? (
        <Card style={{ backgroundColor: colors.forestBg, borderColor: colors.forest }}>
          <StatusLabel
            label={done ? "Concluído" : awaitingClient ? "Aguardando cliente" : "Pago · pode executar"}
            tone="ok"
          />
          <Text
            style={{
              fontFamily: fonts.display,
              fontSize: 22,
              color: colors.forest,
              marginTop: spacing.sm,
            }}
          >
            {brl(order!.provider_net)} {done ? "liberados" : "retidos"}
          </Text>
          <Text style={{ fontFamily: fonts.body, color: colors.mutedDark, marginTop: 6 }}>
            {done
              ? "Cliente confirmou. Valor disponível para saque."
              : awaitingClient
                ? "Você sinalizou a execução. Falta a confirmação do cliente para liberar o pagamento."
                : "O valor fica retido até o cliente confirmar que o serviço foi feito."}
          </Text>
        </Card>
      ) : order ? (
        <Card>
          <StatusLabel
            label={paymentStatusLabel(order.payment_status)}
            tone={paymentStatusTone(order.payment_status)}
          />
          <Text style={{ fontFamily: fonts.body, marginTop: 8 }}>
            Aguardando pagamento do contratante.
          </Text>
        </Card>
      ) : null}

      {paid && !done ? (
        <Card>
          <Text style={{ fontFamily: fonts.bodySemi, color: colors.muted }}>Agendamento</Text>
          <Text
            style={{
              fontFamily: fonts.display,
              fontSize: 17,
              color: order?.scheduled_at ? colors.ink : colors.muted,
              marginTop: 6,
            }}
          >
            {longDateTimeLabel(order?.scheduled_at) || "Sem data combinada"}
          </Text>
          <Text
            style={{
              fontFamily: fonts.body,
              fontSize: 13,
              color: colors.mutedDark,
              marginTop: 4,
              marginBottom: 12,
              lineHeight: 19,
            }}
          >
            Combine com o cliente pelo chat e registre aqui a data e a hora.
          </Text>
          <PrimaryButton
            label={order?.scheduled_at ? "Alterar horário" : "Agendar horário"}
            variant="ink"
            onPress={() => setScheduleOpen(true)}
            disabled={scheduling}
          />
        </Card>
      ) : null}

      <Card>
        <Text style={{ fontFamily: fonts.bodySemi, color: colors.muted }}>Endereço</Text>
        <Text style={{ fontFamily: fonts.body, color: colors.ink, marginTop: 4 }}>
          {req.address_text}
        </Text>
        {req.neighborhood ? (
          <Text style={{ fontFamily: fonts.body, color: colors.muted }}>{req.neighborhood}</Text>
        ) : null}
        <Text style={{ fontFamily: fonts.body, color: colors.ink, marginTop: 12 }}>
          {req.description}
        </Text>
      </Card>

      <View style={{ flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1 }}>
          <PrimaryButton label="Rota" variant="ink" onPress={() => Linking.openURL(mapsUrl)} />
        </View>
        <View style={{ flex: 1 }}>
          <PrimaryButton
            label={
              !paid
                ? "Chat após pagamento"
                : unread
                  ? `Chat (${unread})`
                  : "Chat"
            }
            variant={paid && unread ? "brand" : "outline"}
            onPress={() => {
              if (!paid) {
                setAlert({
                  title: "Chat bloqueado",
                  message: "O chat é liberado após o pagamento do pedido.",
                });
                return;
              }
              router.push(`/(prestador)/job/${id}/chat`);
            }}
          />
        </View>
      </View>

      <Card>
        <Text style={{ fontFamily: fonts.bodySemi }}>Fotos do pedido</Text>
        <PhotoGallery
          urls={(req.photos || []).filter((p) => p.kind === "REQUEST").map((p) => p.url)}
          emptyLabel="Cliente não enviou fotos."
        />
      </Card>

      <Card>
        <Text style={{ fontFamily: fonts.bodySemi }}>Fotos Antes / Depois</Text>
        <Text style={{ fontFamily: fonts.body, color: colors.muted, marginTop: 6 }}>
          A foto “depois” reforça a evidência para o cliente confirmar.
        </Text>
        <PhotoGallery
          urls={(req.photos || []).filter((p) => p.kind === "BEFORE").map((p) => p.url)}
        />
        {paid && !done ? (
          <>
            <PhotoPickerRow
              uris={beforeLocal}
              onChange={setBeforeLocal}
              max={3}
              label="Antes (novas)"
            />
            <PhotoPickerRow
              uris={afterLocal}
              onChange={setAfterLocal}
              max={3}
              label="Depois (novas)"
            />
          </>
        ) : (
          <PhotoGallery
            urls={(req.photos || []).filter((p) => p.kind === "AFTER").map((p) => p.url)}
          />
        )}
      </Card>

      {paid && !done ? (
        <PrimaryButton
          label={
            busy
              ? "…"
              : awaitingClient
                ? "Aguardando confirmação do cliente"
                : "Sinalizar serviço executado"
          }
          variant="forest"
          onPress={onMarkDone}
          disabled={busy || awaitingClient}
        />
      ) : null}

      {done && order ? (
        <ReviewForm
          orderId={order.id}
          title="Como foi o cliente?"
          subtitle="Sua nota ajuda outros prestadores da rede."
        />
      ) : null}

      <ScheduleSheet
        visible={scheduleOpen}
        initial={order?.scheduled_at}
        busy={scheduling}
        onClose={() => setScheduleOpen(false)}
        onConfirm={(iso) => saveSchedule(iso)}
        onClear={() => saveSchedule(null)}
      />

      <AlertPopup
        visible={!!alert}
        title={alert?.title ?? ""}
        message={alert?.message ?? ""}
        onClose={() => setAlert(null)}
      />
    </Screen>
  );
}
