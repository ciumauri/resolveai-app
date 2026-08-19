import { useCallback, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { getMyWallet, listOpenRequests, type ServiceRequest } from "@/lib/api";
import {
  Card,
  Chip,
  EmptyState,
  Field,
  Loader,
  Screen,
  StatusLabel,
  Subtitle,
  Title,
} from "@/components/ui";
import { useSafeBottomPad } from "@/lib/safe-area";
import { brl, colors, fonts, spacing, urgencyLabel } from "@/lib/theme";

/** B3 — Demandas na cidade */
export default function DemandasFeed() {
  const bottomPad = useSafeBottomPad(32);
  const [items, setItems] = useState<ServiceRequest[]>([]);
  const [urgency, setUrgency] = useState("");
  const [bairro, setBairro] = useState("");
  const [wallet, setWallet] = useState("0");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const [reqs, w] = await Promise.all([
      listOpenRequests({
        urgency: urgency || undefined,
        bairro: bairro.trim() || undefined,
      }),
      getMyWallet().catch(() => null),
    ]);
    setItems(reqs);
    if (w) setWallet(String(w.balance_available));
  };

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load()
        .catch(() => {})
        .finally(() => setLoading(false));
    }, [urgency, bairro])
  );

  if (loading) return <Loader />;

  return (
    <Screen>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
        <View style={{ flex: 1 }}>
          <Title style={{ marginBottom: 4 }}>Demandas</Title>
          <Subtitle style={{ marginBottom: spacing.sm }}>
            {items[0]?.category_name || "Sua especialidade"} · {items[0]?.city_name || "Foz"}
          </Subtitle>
        </View>
        <Pressable onPress={() => router.push("/(prestador)/carteira")} hitSlop={8}>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: colors.forest }}>
            Carteira {brl(wallet)} →
          </Text>
        </Pressable>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {[
          ["", "Todas"],
          ["TODAY", "Hoje"],
          ["THIS_WEEK", "Esta semana"],
          ["FLEX", "Sem pressa"],
        ].map(([v, l]) => (
          <Chip key={v || "all"} label={l} active={urgency === v} onPress={() => setUrgency(v)} />
        ))}
      </View>
      <Field
        placeholder="Filtrar bairro (ex.: Centro)"
        value={bairro}
        onChangeText={setBairro}
        style={{ marginBottom: spacing.sm }}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: bottomPad }}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}
      >
        <Text style={{ fontFamily: fonts.bodySemi, color: colors.muted, marginBottom: 8 }}>
          {items.length} demandas abertas
        </Text>
        {items.map((r) => (
          <Pressable key={r.id} onPress={() => router.push(`/(prestador)/orcar/${r.id}`)}>
            <Card hot={r.urgency === "TODAY"}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <StatusLabel
                  label={urgencyLabel(r.urgency)}
                  tone={r.urgency === "TODAY" ? "hot" : "neutral"}
                />
                <Text style={{ fontFamily: fonts.body, color: colors.muted, fontSize: 12 }}>
                  {r.quotes_count || 0} orçamentos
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
                {r.title || r.category_name}
              </Text>
              <Text style={{ fontFamily: fonts.body, color: colors.mutedDark, marginTop: 4 }}>
                {r.neighborhood || "—"} · {r.address_text}
              </Text>
              <Text
                style={{ fontFamily: fonts.bodySemi, color: colors.brand, marginTop: 10 }}
              >
                Orçar →
              </Text>
            </Card>
          </Pressable>
        ))}
        {items.length === 0 && (
          <EmptyState title="Nenhuma demanda" body="Ajuste os filtros ou aguarde novos pedidos." />
        )}
      </ScrollView>
    </Screen>
  );
}
