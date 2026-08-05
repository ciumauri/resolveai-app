import { useCallback, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { listMyRequests, type ServiceRequest } from "@/lib/api";
import {
  Card,
  EmptyState,
  Loader,
  Screen,
  StatusPill,
  Subtitle,
  Title,
} from "@/components/ui";
import { colors, fonts, requestStatusLabel, requestStatusTone, urgencyLabel } from "@/lib/theme";

function openPath(r: ServiceRequest) {
  if (r.status === "DONE") {
    return `/(contratante)/pedido/${r.id}/recibo`;
  }
  if (r.status === "PAID" || r.status === "IN_PROGRESS" || r.status === "AWAITING_PAYMENT") {
    return `/(contratante)/pedido/${r.id}/andamento`;
  }
  if ((r.quotes_count || 0) > 0 || r.status === "QUOTED") {
    return `/(contratante)/pedido/${r.id}/orcamentos`;
  }
  return `/(contratante)/pedido/${r.id}`;
}

/** Lista de pedidos do contratante */
export default function PedidosScreen() {
  const [items, setItems] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      setItems(await listMyRequests());
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [])
  );

  if (loading) return <Loader />;

  return (
    <Screen>
      <Title>Pedidos</Title>
      <Subtitle>Acompanhe orçamentos, pagamento e execução.</Subtitle>
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
          />
        }
      >
        {items.map((r) => (
          <Pressable key={r.id} onPress={() => router.push(openPath(r) as never)}>
            <Card>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ fontFamily: fonts.display, fontSize: 16, color: colors.ink, flex: 1 }}>
                  {r.title || r.category_name}
                </Text>
                <StatusPill label={requestStatusLabel(r.status)} tone={requestStatusTone(r.status)} />
              </View>
              <Text style={{ fontFamily: fonts.body, color: colors.muted, marginTop: 6 }}>
                {r.neighborhood || "—"} · {urgencyLabel(r.urgency)}
              </Text>
            </Card>
          </Pressable>
        ))}
        {items.length === 0 && (
          <EmptyState title="Nenhum pedido" body="Publique um serviço a partir do Início." />
        )}
      </ScrollView>
    </Screen>
  );
}
