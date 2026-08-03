import { useCallback, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { listMyRequests, type ServiceRequest } from "@/lib/api";
import { Card, Loader, Screen, Subtitle, Title } from "@/components/ui";
import { colors } from "@/lib/theme";

export default function PedidosScreen() {
  const [items, setItems] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () =>
    listMyRequests()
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
      <Title>Meus pedidos</Title>
      <Subtitle>Acompanhe orçamentos e pagamentos.</Subtitle>
      <ScrollView refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
        {items.map((r) => (
          <Pressable key={r.id} onPress={() => router.push(`/(contratante)/pedido/${r.id}`)}>
            <Card>
              <Text style={{ fontWeight: "700", color: colors.ink }}>
                {r.title || r.category_name} · {r.status}
              </Text>
              <Text style={{ color: colors.muted, marginTop: 4 }} numberOfLines={2}>
                {r.description}
              </Text>
              {typeof r.notified_count === "number" && (
                <Text style={{ color: colors.forest, marginTop: 6, fontSize: 12 }}>
                  {r.notified_count} notificados · {r.quotes_count ?? 0} orçamentos
                </Text>
              )}
            </Card>
          </Pressable>
        ))}
        {items.length === 0 && <Subtitle>Nenhum pedido ainda.</Subtitle>}
      </ScrollView>
    </Screen>
  );
}
