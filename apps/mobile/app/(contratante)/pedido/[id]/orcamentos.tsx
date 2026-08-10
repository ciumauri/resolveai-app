import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import {
  getOrderForRequest,
  listQuotes,
  type ServiceOrder,
  type ServiceQuote,
} from "@/lib/api";
import {
  AlertPopup,
  BackHeader,
  EmptyState,
  Loader,
  PrimaryButton,
  Screen,
  UnreadBadge,
} from "@/components/ui";
import { brl, colors, fonts, spacing } from "@/lib/theme";
import { useUnreadMessages } from "@/lib/unread";

function initialsFrom(name?: string | null, email?: string | null) {
  const base = name || email?.split("@")[0] || "?";
  return base
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

/** A5 — Orçamentos recebidos (hi-fi) */
export default function OrcamentosScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [quotes, setQuotes] = useState<ServiceQuote[]>([]);
  const [order, setOrder] = useState<ServiceOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<{ title: string; message: string } | null>(null);
  const unread = useUnreadMessages();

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

  const onAccept = (quote: ServiceQuote) => {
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
      <BackHeader />
      <Text
        style={{
          fontFamily: fonts.displayBlack,
          fontSize: 28,
          letterSpacing: -0.8,
          color: colors.ink,
          marginBottom: 6,
        }}
      >
        {quotes.length} orçamento{quotes.length === 1 ? "" : "s"}
      </Text>
      <Text
        style={{
          fontFamily: fonts.body,
          fontSize: 15,
          color: colors.mutedDark,
          marginBottom: spacing.md,
          lineHeight: 22,
        }}
      >
        Você paga só depois de aceitar. Compare e escolha.
      </Text>

      {quotes.map((q) => {
        const name = q.prestador_name || q.prestador_email?.split("@")[0] || "Prestador";
        const rating = q.prestador_rating;
        const jobs = q.prestador_paid_jobs ?? 0;
        return (
          <View
            key={q.id}
            style={{
              backgroundColor: colors.white,
              borderWidth: 1.5,
              borderColor: q.status === "PENDING" ? colors.ink : colors.border,
              borderRadius: 16,
              padding: 16,
              marginBottom: 12,
            }}
          >
            <View style={{ flexDirection: "row", gap: 12, marginBottom: 12 }}>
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
                <Text style={{ fontFamily: fonts.displayBlack, color: colors.white, fontSize: 16 }}>
                  {initialsFrom(q.prestador_name, q.prestador_email)}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fonts.bodySemi, fontSize: 16, color: colors.ink }}>
                  {name}
                </Text>
                <Text style={{ fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginTop: 2 }}>
                  {rating != null && rating > 0 ? `${rating.toFixed(1).replace(".", ",")} · ` : ""}
                  {jobs} serviços
                </Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={{ fontFamily: fonts.displayBlack, fontSize: 20, color: colors.ink }}>
                  {brl(q.amount)}
                </Text>
                <Text style={{ fontFamily: fonts.body, fontSize: 11, color: colors.muted }}>
                  valor final
                </Text>
              </View>
            </View>

            {q.message ? (
              <Text
                style={{
                  fontFamily: fonts.body,
                  fontSize: 14,
                  lineHeight: 21,
                  color: colors.mutedDark,
                  marginBottom: 14,
                }}
              >
                {q.message}
              </Text>
            ) : null}

            {q.status === "PENDING" ? (
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Pressable
                  onPress={() => onAccept(q)}
                  style={{
                    flex: 1,
                    backgroundColor: colors.ink,
                    borderRadius: 12,
                    paddingVertical: 14,
                    alignItems: "center",
                  }}
                >
                  <Text style={{ fontFamily: fonts.bodySemi, color: colors.cream }}>Aceitar</Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    router.push(
                      `/(contratante)/pedido/${id}/chat?prestador=${q.prestador_id}`
                    )
                  }
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    paddingHorizontal: 18,
                    borderWidth: 1.5,
                    borderColor: colors.ink,
                    borderRadius: 12,
                    paddingVertical: 14,
                    justifyContent: "center",
                  }}
                >
                  <Text style={{ fontFamily: fonts.bodySemi, color: colors.ink }}>Chat</Text>
                  <UnreadBadge count={unread.by_thread[`${id}:${q.prestador_id}`] ?? 0} />
                </Pressable>
              </View>
            ) : null}
          </View>
        );
      })}

      {quotes.length === 0 ? (
        <EmptyState
          title="Aguardando orçamentos"
          body="Os prestadores avisados ainda estão respondendo."
        />
      ) : null}

      <Text
        style={{
          fontFamily: fonts.body,
          fontSize: 13,
          color: colors.muted,
          textAlign: "center",
          marginVertical: 12,
        }}
      >
        Você paga só depois de aceitar.
      </Text>

      {order?.payment_status === "PENDING" ? (
        <PrimaryButton
          label="Continuar para pagamento"
          onPress={() => router.push(`/(contratante)/checkout/${order.id}`)}
        />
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
