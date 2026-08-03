import { useCallback, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { listOpenRequests, type ServiceRequest } from "@/lib/api";
import { Card, Loader, Screen, Subtitle, Title } from "@/components/ui";
import { colors } from "@/lib/theme";

/** Lista simplificada de jobs / demandas em que o prestador pode atuar */
export default function JobsScreen() {
  const [items, setItems] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () =>
    listOpenRequests()
      .then(setItems)
      .catch(() => {})
      .finally(() => setLoading(false));

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  if (loading) return <Loader />;

  return (
    <Screen>
      <Title>Jobs</Title>
      <Subtitle>Demandas abertas na sua cidade.</Subtitle>
      <ScrollView refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
        {items.map((r) => (
          <Pressable key={r.id} onPress={() => router.push(`/(prestador)/job/${r.id}`)}>
            <Card>
              <Text style={{ fontWeight: "700", color: colors.ink }}>
                {r.title || r.category_name}
              </Text>
              <Text style={{ color: colors.muted, marginTop: 4 }}>{r.status}</Text>
            </Card>
          </Pressable>
        ))}
        {items.length === 0 && <Subtitle>Nenhum job no momento.</Subtitle>}
      </ScrollView>
    </Screen>
  );
}
