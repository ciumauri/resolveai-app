import { useCallback, useState } from "react";
import { Text, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import {
  clientConfirmComplete,
  getOrderForRequest,
  getServiceRequest,
  type ServiceOrder,
  type ServiceRequest,
} from "@/lib/api";
import {
  AlertPopup,
  Card,
  Loader,
  PrimaryButton,
  Screen,
  StatusPill,
  Subtitle,
  Title,
} from "@/components/ui";
import { brl, colors, fonts, requestStatusLabel, spacing } from "@/lib/theme";

/** A8 — Em andamento */
export default function AndamentoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [req, setReq] = useState<ServiceRequest | null>(null);
  const [order, setOrder] = useState<ServiceOrder | null>(null);
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState<{ title: string; message: string } | null>(null);

  useFocusEffect(
    useCallback(() => {
      Promise.all([getServiceRequest(id), getOrderForRequest(id).catch(() => null)])
        .then(([r, o]) => {
          setReq(r);
          setOrder(o);
          if (o?.payment_status === "PAID" && r.status === "DONE") {
            router.replace(`/(contratante)/pedido/${id}/recibo`);
          }
        })
        .catch((e) => setAlert({ title: "Erro", message: e.message }));
    }, [id])
  );

  if (!req) return <Loader />;

  const paid = order?.payment_status === "PAID";
  const providerSignaled = req.status === "IN_PROGRESS";
  const done = req.status === "DONE";

  const steps = [
    { label: "Orçamento aceito", done: true },
    {
      label: "Pagamento",
      done: paid || order?.payment_status === "PENDING",
      active: order?.payment_status === "PENDING",
    },
    {
      label: "Prestador a caminho / executando",
      done: paid && (providerSignaled || done),
      active: paid && !providerSignaled && !done,
    },
    {
      label: "Prestador sinalizou execução",
      done: providerSignaled || done,
      active: providerSignaled && !done,
    },
    { label: "Você confirma e libera o pagamento", done },
  ];

  const short = id.replace(/-/g, "").slice(0, 4).toUpperCase();

  const onConfirm = async () => {
    setBusy(true);
    try {
      await clientConfirmComplete(id);
      router.replace(`/(contratante)/pedido/${id}/recibo`);
    } catch (e) {
      setAlert({
        title: "Não foi possível confirmar",
        message: e instanceof Error ? e.message : "Falha",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Title style={{ marginBottom: 0 }}>Pedido #{short}</Title>
        <StatusPill
          label={paid ? (done ? "Concluído" : "Pago") : requestStatusLabel(req.status)}
          tone={paid ? "ok" : "hot"}
        />
      </View>
      <Subtitle>Você valida a conclusão para liberar o valor ao prestador.</Subtitle>

      {order ? (
        <Card>
          <Text style={{ fontFamily: fonts.bodySemi, color: colors.muted }}>Total</Text>
          <Text style={{ fontFamily: fonts.display, fontSize: 24 }}>{brl(order.gross_amount)}</Text>
        </Card>
      ) : null}

      <Card>
        {steps.map((s, i) => (
          <View
            key={s.label}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              marginBottom: i === steps.length - 1 ? 0 : spacing.md,
            }}
          >
            <View
              style={{
                width: 12,
                height: 12,
                borderRadius: 6,
                backgroundColor: s.active
                  ? colors.brand
                  : s.done
                    ? colors.forest
                    : colors.border,
              }}
            />
            <Text
              style={{
                fontFamily: s.active ? fonts.bodySemi : fonts.body,
                color: s.active ? colors.ink : colors.mutedDark,
                fontSize: 15,
                flex: 1,
              }}
            >
              {s.label}
            </Text>
          </View>
        ))}
      </Card>

      {order?.payment_status === "PENDING" && (
        <PrimaryButton
          label="Ir ao checkout"
          onPress={() => router.push(`/(contratante)/checkout/${order.id}`)}
        />
      )}
      {paid && !done && (
        <>
          <Card style={{ backgroundColor: colors.forestBg, borderColor: colors.forest }}>
            <Text style={{ fontFamily: fonts.body, color: colors.mutedDark, lineHeight: 20 }}>
              {providerSignaled
                ? "O prestador sinalizou que concluiu. Confirme só se o serviço ficou ok — isso libera o pagamento na carteira dele."
                : "O valor está retido. Você pode confirmar quando o serviço estiver feito (mesmo sem o prestador sinalizar)."}
            </Text>
          </Card>
          <PrimaryButton
            label={busy ? "…" : "Confirmar conclusão e liberar pagamento"}
            variant="ink"
            onPress={onConfirm}
            disabled={busy}
          />
          <PrimaryButton
            label="Abrir chamado"
            variant="outline"
            onPress={() => router.push(`/(contratante)/pedido/${id}/chamado`)}
          />
          <PrimaryButton
            label="Chat com o prestador"
            variant="outline"
            onPress={() => router.push(`/(contratante)/pedido/${id}/chat`)}
          />
        </>
      )}

      <AlertPopup
        visible={!!alert}
        title={alert?.title ?? ""}
        message={alert?.message ?? ""}
        onClose={() => setAlert(null)}
      />
    </Screen>
  );
}
