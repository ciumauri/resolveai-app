import { useCallback, useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { listMyJobs, listMyQuotes } from "@/lib/api";
import {
  Card,
  Chip,
  EmptyState,
  Loader,
  Screen,
  StatusPill,
  Subtitle,
  Title,
} from "@/components/ui";
import { useSafeBottomPad } from "@/lib/safe-area";
import { brl, colors, fonts, paymentStatusLabel, paymentStatusTone, quoteStatusLabel } from "@/lib/theme";

type Tab = "agendados" | "orcados" | "concluidos";

/** B11 — Meus jobs · agenda */
export default function JobsScreen() {
  const bottomPad = useSafeBottomPad(32);
  const [jobs, setJobs] = useState<Awaited<ReturnType<typeof listMyJobs>>["items"]>([]);
  const [quotes, setQuotes] = useState<Awaited<ReturnType<typeof listMyQuotes>>["items"]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("agendados");

  const load = () =>
    Promise.all([listMyJobs().catch(() => ({ items: [] })), listMyQuotes().catch(() => ({ items: [] }))])
      .then(([j, q]) => {
        setJobs(j.items);
        setQuotes(q.items);
      })
      .finally(() => setLoading(false));

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [])
  );

  const agendados = useMemo(
    () =>
      jobs.filter(
        (j) =>
          j.payment_status === "PAID" &&
          j.status !== "DONE" &&
          j.status !== "CANCELED"
      ),
    [jobs]
  );
  const concluidos = useMemo(() => jobs.filter((j) => j.status === "DONE"), [jobs]);
  const orcados = useMemo(
    () => quotes.filter((q) => q.status === "PENDING" || q.status === "REJECTED"),
    [quotes]
  );

  const weekNet = useMemo(
    () =>
      agendados.reduce((sum, j) => sum + Number(j.provider_net || 0), 0),
    [agendados]
  );

  if (loading) return <Loader />;

  return (
    <Screen>
      <Title>Meus jobs</Title>
      <Subtitle>
        {agendados.length} em agenda
        {weekNet > 0 ? ` · ${brl(weekNet)} a receber` : ""}
      </Subtitle>

      <View style={{ flexDirection: "row", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
        <Chip label="Agendados" active={tab === "agendados"} onPress={() => setTab("agendados")} />
        <Chip label="Orçados" active={tab === "orcados"} onPress={() => setTab("orcados")} />
        <Chip label="Concluídos" active={tab === "concluidos"} onPress={() => setTab("concluidos")} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: bottomPad }}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}
      >
        {tab === "orcados"
          ? orcados.map((q) => (
              <Pressable
                key={q.id}
                onPress={() => router.push(`/(prestador)/orcar/${q.request_id}`)}
              >
                <Card>
                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                    <StatusPill label={quoteStatusLabel(q.status)} tone="brand" />
                    <Text style={{ fontFamily: fonts.body, fontSize: 12, color: colors.muted }}>
                      Orçamento
                    </Text>
                  </View>
                  <Text
                    style={{
                      fontFamily: fonts.display,
                      fontSize: 17,
                      color: colors.ink,
                      marginTop: 8,
                    }}
                  >
                    {q.title || "Serviço"}
                  </Text>
                  <Text style={{ fontFamily: fonts.body, color: colors.muted, marginTop: 4 }}>
                    {q.neighborhood || "—"}
                  </Text>
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      marginTop: 10,
                      paddingTop: 10,
                      borderTopWidth: 1,
                      borderTopColor: "#EFEAE1",
                    }}
                  >
                    <Text style={{ fontFamily: fonts.body, color: colors.muted, fontSize: 13 }}>
                      Valor ofertado
                    </Text>
                    <Text style={{ fontFamily: fonts.display, fontSize: 18, color: colors.forest }}>
                      {brl(q.amount)}
                    </Text>
                  </View>
                </Card>
              </Pressable>
            ))
          : (tab === "agendados" ? agendados : concluidos).map((j) => (
              <Pressable
                key={j.id}
                onPress={() => router.push(`/(prestador)/job/${j.request_id}`)}
              >
                <Card>
                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                    <StatusPill
                      label={
                        tab === "concluidos"
                          ? "Concluído"
                          : paymentStatusLabel(j.payment_status)
                      }
                      tone={
                        tab === "concluidos" ? "ok" : paymentStatusTone(j.payment_status)
                      }
                    />
                    <Text style={{ fontFamily: fonts.body, fontSize: 12, color: colors.muted }}>
                      {j.neighborhood || "—"}
                    </Text>
                  </View>
                  <Text
                    style={{
                      fontFamily: fonts.display,
                      fontSize: 17,
                      color: colors.ink,
                      marginTop: 8,
                    }}
                  >
                    {j.title || "Serviço"}
                  </Text>
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      marginTop: 10,
                      paddingTop: 10,
                      borderTopWidth: 1,
                      borderTopColor: "#EFEAE1",
                    }}
                  >
                    <Text style={{ fontFamily: fonts.body, color: colors.muted, fontSize: 13 }}>
                      Você recebe
                    </Text>
                    <Text style={{ fontFamily: fonts.display, fontSize: 18, color: colors.forest }}>
                      {brl(j.provider_net)}
                    </Text>
                  </View>
                </Card>
              </Pressable>
            ))}

        {tab === "agendados" && agendados.length === 0 && (
          <EmptyState
            title="Nenhum job agendado"
            body="Quando um orçamento for aceito e pago, ele aparece aqui."
          />
        )}
        {tab === "orcados" && orcados.length === 0 && (
          <EmptyState title="Nenhum orçamento pendente" body="Responda demandas abertas na aba Demandas." />
        )}
        {tab === "concluidos" && concluidos.length === 0 && (
          <EmptyState title="Nada concluído ainda" body="Jobs finalizados pelo cliente entram aqui." />
        )}
      </ScrollView>
    </Screen>
  );
}
