import { useCallback, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import {
  getMyCategories,
  getMyWallet,
  listCategories,
  listOpenRequests,
  type ServiceRequest,
} from "@/lib/api";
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

const URGENCY_FILTERS: [string, string][] = [
  ["", "Todas"],
  ["TODAY", "Hoje"],
  ["THIS_WEEK", "Esta semana"],
  ["FLEX", "Sem pressa"],
];

/** B3 — Demandas na cidade */
export default function DemandasFeed() {
  const bottomPad = useSafeBottomPad(32);
  const [items, setItems] = useState<ServiceRequest[]>([]);
  const [urgency, setUrgency] = useState("");
  const [bairro, setBairro] = useState("");
  const [wallet, setWallet] = useState("0");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [catLabel, setCatLabel] = useState("Suas categorias");

  const load = async () => {
    setError(null);
    const [reqs, w, myCatIds, allCats] = await Promise.all([
      listOpenRequests({
        urgency: urgency || undefined,
        bairro: bairro.trim() || undefined,
      }),
      getMyWallet().catch(() => null),
      getMyCategories().catch(() => [] as string[]),
      listCategories().catch(() => []),
    ]);
    setItems(reqs);
    if (w) setWallet(String(w.balance_available));
    const names = myCatIds
      .map((id) => allCats.find((c) => c.id === id)?.name)
      .filter(Boolean) as string[];
    setCatLabel(names.length ? names.join(", ") : "Nenhuma categoria");
  };

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load()
        .catch((e) => {
          setItems([]);
          setError(e instanceof Error ? e.message : "Não foi possível carregar demandas.");
        })
        .finally(() => setLoading(false));
    }, [urgency, bairro])
  );

  if (loading) return <Loader />;

  const filterActive = Boolean(urgency || bairro.trim());
  const urgencyName = URGENCY_FILTERS.find(([v]) => v === urgency)?.[1] || "Todas";

  return (
    <Screen>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
        <View style={{ flex: 1, paddingRight: 12 }}>
          <Title style={{ marginBottom: 4 }}>Demandas</Title>
          <Subtitle style={{ marginBottom: spacing.sm }}>
            {catLabel}
          </Subtitle>
        </View>
        <Pressable onPress={() => router.push("/(prestador)/carteira")} hitSlop={8}>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: colors.forest }}>
            Carteira {brl(wallet)} →
          </Text>
        </Pressable>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {URGENCY_FILTERS.map(([v, l]) => (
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
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={() => {
              load().catch((e) => {
                setError(e instanceof Error ? e.message : "Falha ao atualizar.");
              });
            }}
          />
        }
      >
        <Text style={{ fontFamily: fonts.bodySemi, color: colors.muted, marginBottom: 8 }}>
          {items.length} demandas abertas
          {filterActive ? ` · filtro: ${urgencyName}` : ""}
        </Text>

        {error ? (
          <Text style={{ fontFamily: fonts.body, color: colors.error, marginBottom: 12 }}>{error}</Text>
        ) : null}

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
                {r.category_name} · {r.neighborhood || "—"} · {r.address_text}
              </Text>
              <Text
                style={{
                  fontFamily: fonts.bodySemi,
                  color: r.quoted_by_me ? colors.forest : colors.brand,
                  marginTop: 10,
                }}
              >
                {r.quoted_by_me ? "Orçado · ver →" : "Orçar →"}
              </Text>
            </Card>
          </Pressable>
        ))}
        {items.length === 0 && !error ? (
          <EmptyState
            title="Nenhuma demanda"
            body={
              filterActive
                ? `Nada com o filtro “${urgencyName}”${bairro.trim() ? ` · ${bairro.trim()}` : ""}. Toque em Todas ou limpe o bairro — pedidos “Hoje” / “Esta semana” não aparecem em “Sem pressa”.`
                : catLabel === "Nenhuma categoria"
                  ? "Configure suas categorias em Conta → Editar. Só assim você entra no matching."
                  : `Não há pedidos abertos em ${catLabel} na sua cidade/área. Puxe para atualizar.`
            }
          />
        ) : null}
        {items.length === 0 && filterActive ? (
          <Pressable
            onPress={() => {
              setUrgency("");
              setBairro("");
            }}
            style={{
              marginTop: 12,
              alignItems: "center",
              paddingVertical: 14,
              backgroundColor: colors.ink,
              borderRadius: 12,
            }}
          >
            <Text style={{ fontFamily: fonts.bodySemi, color: colors.cream }}>Limpar filtros</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </Screen>
  );
}
