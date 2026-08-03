import { useCallback, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { listOpenRequests, type ServiceRequest } from "@/lib/api";
import { Chip, Loader, Screen, Subtitle, Title, Card } from "@/components/ui";
import { colors } from "@/lib/theme";

function urgencyLabel(u?: string) {
  if (u === "TODAY") return "Hoje";
  if (u === "THIS_WEEK") return "Semana";
  return "Flex";
}

/** B3 — Feed de demandas */
export default function DemandasFeed() {
  const [items, setItems] = useState<ServiceRequest[]>([]);
  const [urgency, setUrgency] = useState("");
  const [loading, setLoading] = useState(true);

  const load = () =>
    listOpenRequests({ urgency: urgency || undefined })
      .then(setItems)
      .catch(() => {})
      .finally(() => setLoading(false));

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [urgency])
  );

  if (loading) return <Loader />;

  return (
    <Screen>
      <Title>Demandas</Title>
      <Subtitle>Ordenadas por urgência — matching híbrido.</Subtitle>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {[
          ["", "Todas"],
          ["TODAY", "Hoje"],
          ["THIS_WEEK", "Semana"],
          ["FLEX", "Flex"],
        ].map(([v, l]) => (
          <Chip key={v || "all"} label={l} active={urgency === v} onPress={() => setUrgency(v)} />
        ))}
      </View>
      <ScrollView refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
        {items.map((r) => (
          <Pressable key={r.id} onPress={() => router.push(`/(prestador)/orcar/${r.id}`)}>
            <Card>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ fontWeight: "700", color: colors.ink, flex: 1 }}>
                  {r.title || r.category_name}
                </Text>
                <Text style={{ color: colors.brand, fontWeight: "700", fontSize: 12 }}>
                  {urgencyLabel(r.urgency)}
                </Text>
              </View>
              {r.neighborhood ? (
                <Text style={{ color: colors.forest, marginTop: 4 }}>{r.neighborhood}</Text>
              ) : null}
              <Text style={{ color: colors.muted, marginTop: 6 }} numberOfLines={2}>
                {r.description}
              </Text>
            </Card>
          </Pressable>
        ))}
        {items.length === 0 && <Subtitle>Nenhuma demanda aberta.</Subtitle>}
      </ScrollView>
    </Screen>
  );
}
