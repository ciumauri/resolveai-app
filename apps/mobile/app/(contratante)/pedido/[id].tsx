import { useCallback, useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import {
  acceptQuote,
  getOrderForRequest,
  getServiceRequest,
  listQuotes,
  type ServiceOrder,
  type ServiceQuote,
  type ServiceRequest,
} from "@/lib/api";
import { Card, Loader, PrimaryButton, Screen, Subtitle, Title } from "@/components/ui";
import { colors } from "@/lib/theme";

/** A4 Publicado / A5 Orçamentos / A8 Em andamento / A9 Recibo */
export default function PedidoDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [req, setReq] = useState<ServiceRequest | null>(null);
  const [quotes, setQuotes] = useState<ServiceQuote[]>([]);
  const [order, setOrder] = useState<ServiceOrder | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const r = await getServiceRequest(id);
    setReq(r);
    setQuotes(await listQuotes(id));
    if (["AWAITING_PAYMENT", "PAID", "DONE", "IN_PROGRESS"].includes(r.status)) {
      try {
        setOrder(await getOrderForRequest(id));
      } catch {
        /* sem pedido */
      }
    }
  };

  useFocusEffect(
    useCallback(() => {
      load().catch((e) => Alert.alert("Erro", e.message));
    }, [id])
  );

  if (!req) return <Loader />;

  const onAccept = async (quoteId: string) => {
    setBusy(true);
    try {
      const o = await acceptQuote(id, quoteId);
      setOrder(o);
      router.push(`/(contratante)/checkout/${o.id}`);
    } catch (e) {
      Alert.alert("Erro", e instanceof Error ? e.message : "Falha");
    } finally {
      setBusy(false);
    }
  };

  if (order?.payment_status === "PAID") {
    /** A9 — Recibo */
    return (
      <Screen>
        <ScrollView>
          <Title>Recibo</Title>
          <Subtitle>Pagamento confirmado na plataforma.</Subtitle>
          <Card>
            <Text style={{ fontWeight: "700" }}>R$ {Number(order.gross_amount).toFixed(2)}</Text>
            <Text style={{ color: colors.muted, marginTop: 8 }}>
              Plataforma R$ {Number(order.platform_fee).toFixed(2)}
            </Text>
            <Text style={{ color: colors.muted }}>
              Indicação R$ {Number(order.referral_fee).toFixed(2)}
            </Text>
            <Text style={{ color: colors.forest, marginTop: 8 }}>
              Prestador R$ {Number(order.provider_net).toFixed(2)}
            </Text>
          </Card>
          <PrimaryButton label="Voltar aos pedidos" onPress={() => router.push("/(contratante)/pedidos")} />
        </ScrollView>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView>
        <Title>{req.title || req.category_name || "Pedido"}</Title>
        {/* A4 */}
        {typeof req.notified_count === "number" && (
          <Subtitle>
            {req.notified_count} prestadores notificados · status {req.status}
          </Subtitle>
        )}
        <Card>
          <Text style={{ color: colors.ink }}>{req.description}</Text>
          <Text style={{ color: colors.muted, marginTop: 8 }}>{req.address_text}</Text>
          {req.neighborhood ? (
            <Text style={{ color: colors.forest, marginTop: 4 }}>{req.neighborhood}</Text>
          ) : null}
        </Card>

        <Title>Orçamentos</Title>
        {quotes.map((q) => (
          <Card key={q.id}>
            <Text style={{ fontWeight: "700" }}>R$ {Number(q.amount).toFixed(2)}</Text>
            <Text style={{ color: colors.muted }}>{q.prestador_email || q.status}</Text>
            {q.message ? <Text style={{ marginTop: 6 }}>{q.message}</Text> : null}
            {q.status === "PENDING" && (
              <PrimaryButton
                label={busy ? "…" : "Aceitar"}
                onPress={() => onAccept(q.id)}
                disabled={busy}
              />
            )}
          </Card>
        ))}
        {quotes.length === 0 && <Subtitle>Aguardando orçamentos…</Subtitle>}

        {order?.payment_status === "PENDING" && (
          <View style={{ marginTop: 12 }}>
            <PrimaryButton
              label="Ir ao checkout"
              onPress={() => router.push(`/(contratante)/checkout/${order.id}`)}
            />
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}
