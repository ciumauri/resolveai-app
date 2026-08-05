import { useCallback, useState } from "react";
import { Alert, Text, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import {
  getOrderForRequest,
  getServiceRequest,
  type ServiceOrder,
  type ServiceRequest,
} from "@/lib/api";
import {
  Card,
  Loader,
  PrimaryButton,
  Screen,
  StatusPill,
  Subtitle,
  Title,
} from "@/components/ui";
import { brl, colors, fonts, spacing } from "@/lib/theme";

/** A8 — Em andamento */
export default function AndamentoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [req, setReq] = useState<ServiceRequest | null>(null);
  const [order, setOrder] = useState<ServiceOrder | null>(null);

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
        .catch((e) => Alert.alert("Erro", e.message));
    }, [id])
  );

  if (!req) return <Loader />;

  const steps = [
    { label: "Orçamento aceito", done: true },
    { label: "Pagamento PIX", done: order?.payment_status === "PAID" || order?.payment_status === "PENDING" },
    {
      label: "Prestador a caminho",
      done: order?.payment_status === "PAID",
      active: order?.payment_status === "PAID" && req.status !== "DONE",
    },
    { label: "Serviço concluído", done: req.status === "DONE" },
  ];

  const short = id.replace(/-/g, "").slice(0, 4).toUpperCase();

  return (
    <Screen scroll>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Title style={{ marginBottom: 0 }}>Pedido #{short}</Title>
        <StatusPill
          label={order?.payment_status === "PAID" ? "Pago" : req.status}
          tone={order?.payment_status === "PAID" ? "ok" : "hot"}
        />
      </View>
      <Subtitle>Acompanhe a execução após o pagamento.</Subtitle>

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
      {order?.payment_status === "PAID" && (
        <PrimaryButton
          label="Confirmar conclusão"
          variant="ink"
          onPress={() => router.push(`/(contratante)/pedido/${id}/recibo`)}
        />
      )}
    </Screen>
  );
}
