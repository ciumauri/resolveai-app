import { useCallback, useState } from "react";
import { Text, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import {
  getOrderForRequest,
  listQuotes,
  type ServiceOrder,
  type ServiceQuote,
} from "@/lib/api";
import {
  AlertPopup,
  Card,
  EmptyState,
  Loader,
  PrimaryButton,
  Screen,
  StatusPill,
  Subtitle,
  Title,
} from "@/components/ui";
import { brl, colors, fonts, quoteStatusLabel, spacing } from "@/lib/theme";

/** A5 — Orçamentos recebidos */
export default function OrcamentosScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [quotes, setQuotes] = useState<ServiceQuote[]>([]);
  const [order, setOrder] = useState<ServiceOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<{ title: string; message: string } | null>(null);

  const load = async () => {
    setQuotes(await listQuotes(id));
    try {
      setOrder(await getOrderForRequest(id));
    } catch {
      setOrder(null);
    }
  };

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load()
        .catch((e) => setAlert({ title: "Erro", message: e.message }))
        .finally(() => setLoading(false));
    }, [id])
  );

  if (loading) return <Loader />;

  const onAccept = async (quote: ServiceQuote) => {
    router.push({
      pathname: "/(contratante)/prestador/[id]",
      params: {
        id: quote.prestador_id,
        requestId: id,
        quoteId: quote.id,
        amount: String(quote.amount),
      },
    });
  };

  return (
    <Screen scroll>
      <Title>Orçamentos</Title>
      <Subtitle>Você paga só depois de aceitar. Compare e escolha.</Subtitle>

      {quotes.map((q) => (
        <Card key={q.id} hot={q.status === "PENDING"}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ fontFamily: fonts.bodySemi, color: colors.ink, flex: 1 }}>
              {q.prestador_email || "Prestador"}
            </Text>
            <StatusPill
              label={quoteStatusLabel(q.status)}
              tone={q.status === "ACCEPTED" ? "ok" : "brand"}
            />
          </View>
          <Text
            style={{
              fontFamily: fonts.displayBlack,
              fontSize: 28,
              color: colors.ink,
              marginTop: spacing.sm,
            }}
          >
            {brl(q.amount)}
          </Text>
          {q.message ? (
            <Text style={{ fontFamily: fonts.body, color: colors.mutedDark, marginTop: 8 }}>
              “{q.message}”
            </Text>
          ) : null}
          {q.status === "PENDING" && (
            <View style={{ marginTop: 8, gap: 4 }}>
              <PrimaryButton
                label="Aceitar"
                onPress={() => onAccept(q)}
              />
              <PrimaryButton
                label="Chat"
                variant="outline"
                onPress={() => router.push(`/(contratante)/pedido/${id}/chat`)}
              />
            </View>
          )}
        </Card>
      ))}

      {quotes.length === 0 && (
        <EmptyState title="Aguardando orçamentos" body="Os prestadores avisados ainda estão respondendo." />
      )}

      {order?.payment_status === "PENDING" && (
        <PrimaryButton
          label="Continuar para pagamento"
          variant="ink"
          onPress={() => router.push(`/(contratante)/checkout/${order.id}`)}
        />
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
