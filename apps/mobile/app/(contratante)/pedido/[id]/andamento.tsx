import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import {
  clientConfirmComplete,
  getOrderForRequest,
  getPrestadorProfile,
  getServiceRequest,
  type ServiceOrder,
  type ServiceRequest,
} from "@/lib/api";
import {
  AlertPopup,
  Loader,
  PrimaryButton,
  Screen,
  StatusLabel,
  UnreadBadge,
} from "@/components/ui";
import { longDateTimeLabel } from "@/lib/datetime";
import { useUnreadForRequest } from "@/lib/unread";
import { colors, fonts, spacing } from "@/lib/theme";

/** A8 — Em andamento (hi-fi) */
export default function AndamentoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [req, setReq] = useState<ServiceRequest | null>(null);
  const [order, setOrder] = useState<ServiceOrder | null>(null);
  const [prestadorName, setPrestadorName] = useState("Prestador");
  const [prestadorInitials, setPrestadorInitials] = useState("??");
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState<{ title: string; message: string } | null>(null);
  const unread = useUnreadForRequest(id);

  useFocusEffect(
    useCallback(() => {
      Promise.all([getServiceRequest(id), getOrderForRequest(id).catch(() => null)])
        .then(async ([r, o]) => {
          setReq(r);
          setOrder(o);
          if (o?.payment_status === "PAID" && r.status === "DONE") {
            router.replace(`/(contratante)/pedido/${id}/recibo`);
            return;
          }
          if (o?.prestador_id) {
            const p = await getPrestadorProfile(o.prestador_id).catch(() => null);
            if (p) {
              const name = p.full_name || p.email?.split("@")[0] || "Prestador";
              setPrestadorName(name);
              setPrestadorInitials(
                name
                  .split(/\s+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((x) => x[0])
                  .join("")
                  .toUpperCase()
              );
            }
          }
        })
        .catch((e) => setAlert({ title: "Erro", message: e.message }));
    }, [id])
  );

  if (!req) return <Loader />;

  const paid = order?.payment_status === "PAID";
  const providerSignaled = req.status === "IN_PROGRESS";
  const done = req.status === "DONE";
  const short = id.replace(/-/g, "").slice(0, 4).toUpperCase();

  const steps = [
    { label: "Orçamento aceito", done: true, active: false, hint: "" },
    {
      label: "Pagamento confirmado",
      done: paid,
      active: order?.payment_status === "PENDING",
      hint: paid ? "PIX" : "",
    },
    {
      label: "Prestador a caminho",
      done: paid && (providerSignaled || done),
      active: paid && !providerSignaled && !done,
      hint: paid && !providerSignaled && !done ? "Agora" : "",
    },
    {
      label: "Serviço concluído",
      done,
      active: providerSignaled && !done,
      hint: "Você confirma e o valor é liberado",
    },
  ];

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
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: spacing.md,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace("/(contratante)/pedidos"))}
            hitSlop={12}
            accessibilityLabel="Voltar"
          >
            <Text style={{ fontSize: 22, color: colors.ink }}>←</Text>
          </Pressable>
          <Text style={{ fontFamily: fonts.displayBlack, fontSize: 26, color: colors.ink }}>
            Pedido #{short}
          </Text>
        </View>
        <StatusLabel
          label={paid ? "Pago" : "Aguardando pagamento"}
          tone={paid ? "ok" : "hot"}
        />
      </View>

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          backgroundColor: colors.white,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: 16,
          padding: 14,
          marginBottom: spacing.md,
        }}
      >
        <View
          style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: colors.brand,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontFamily: fonts.displayBlack, color: colors.white }}>{prestadorInitials}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 16, color: colors.ink }}>
            {prestadorName}
          </Text>
          <Text style={{ fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginTop: 2 }}>
            {providerSignaled
              ? "Sinalizou conclusão — confirme se ficou ok"
              : paid
                ? "A caminho / em execução"
                : "Aguardando pagamento"}
          </Text>
        </View>
        {paid ? (
        <Pressable
          onPress={() =>
            router.push(
              order?.prestador_id
                ? `/(contratante)/pedido/${id}/chat?prestador=${order.prestador_id}`
                : `/(contratante)/pedido/${id}/chat`
            )
          }
          hitSlop={10}
          accessibilityLabel={unread ? `Chat, ${unread} não lidas` : "Chat"}
        >
          <Text style={{ fontSize: 20 }}>💬</Text>
          <UnreadBadge
            count={unread}
            style={{ position: "absolute", top: -6, right: -10 }}
          />
        </Pressable>
        ) : null}
      </View>

      {paid && !done ? (
        <View
          style={{
            backgroundColor: colors.white,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 16,
            padding: 14,
            marginBottom: spacing.md,
          }}
        >
          <Text
            style={{
              fontFamily: fonts.bodySemi,
              fontSize: 11,
              letterSpacing: 1.2,
              textTransform: "uppercase",
              color: colors.muted,
            }}
          >
            Agendamento
          </Text>
          <Text
            style={{
              fontFamily: fonts.display,
              fontSize: 16,
              color: order?.scheduled_at ? colors.ink : colors.muted,
              marginTop: 4,
            }}
          >
            {longDateTimeLabel(order?.scheduled_at) ||
              "A combinar com o prestador pelo chat"}
          </Text>
        </View>
      ) : null}

      <View
        style={{
          backgroundColor: colors.white,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: 16,
          padding: 18,
          marginBottom: spacing.md,
        }}
      >
        {steps.map((s, i) => (
          <View
            key={s.label}
            style={{
              flexDirection: "row",
              gap: 14,
              marginBottom: i === steps.length - 1 ? 0 : 18,
            }}
          >
            <View style={{ alignItems: "center", width: 18 }}>
              <View
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: 7,
                  backgroundColor: s.active
                    ? colors.brand
                    : s.done
                      ? colors.forest
                      : colors.borderStrong,
                  borderWidth: s.active ? 3 : 0,
                  borderColor: s.active ? "#E8C547" : "transparent",
                }}
              />
              {i < steps.length - 1 ? (
                <View
                  style={{
                    width: 2,
                    flex: 1,
                    minHeight: 22,
                    backgroundColor: s.done ? colors.forest : colors.border,
                    marginTop: 4,
                  }}
                />
              ) : null}
            </View>
            <View style={{ flex: 1, paddingTop: 0 }}>
              <Text
                style={{
                  fontFamily: s.active || s.done ? fonts.bodySemi : fonts.body,
                  fontSize: 15,
                  color: colors.ink,
                }}
              >
                {s.label}
              </Text>
              {s.hint ? (
                <Text style={{ fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginTop: 2 }}>
                  {s.hint}
                </Text>
              ) : null}
            </View>
          </View>
        ))}
      </View>

      {order?.payment_status === "PENDING" ? (
        <PrimaryButton
          label="Ir ao checkout"
          onPress={() => router.push(`/(contratante)/checkout/${order.id}`)}
        />
      ) : null}

      {paid && !done ? (
        <>
          <PrimaryButton
            label={busy ? "…" : "Confirmar conclusão"}
            variant="ink"
            onPress={onConfirm}
            disabled={busy}
          />
          <PrimaryButton
            label="Abrir chamado"
            variant="outline"
            onPress={() => router.push(`/(contratante)/pedido/${id}/chamado`)}
          />
        </>
      ) : null}

      <AlertPopup
        visible={!!alert}
        title={alert?.title ?? ""}
        message={alert?.message ?? ""}
        onClose={() => setAlert(null)}
      />
    </Screen>
  );
}
