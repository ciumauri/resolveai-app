import { useCallback, useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { listMyRequests, type ServiceRequest } from "@/lib/api";
import {
  Card,
  Chip,
  EmptyState,
  Loader,
  Screen,
  StatusPill,
  Title,
} from "@/components/ui";
import { colors, fonts, requestStatusLabel, requestStatusTone, urgencyLabel } from "@/lib/theme";

type Tab = "todos" | "andamento" | "concluidos";

function openPath(r: ServiceRequest) {
  if (r.status === "DONE") return `/(contratante)/pedido/${r.id}/recibo`;
  if (r.status === "PAID" || r.status === "IN_PROGRESS" || r.status === "AWAITING_PAYMENT") {
    return `/(contratante)/pedido/${r.id}/andamento`;
  }
  if ((r.quotes_count || 0) > 0 || r.status === "QUOTED") {
    return `/(contratante)/pedido/${r.id}/orcamentos`;
  }
  return `/(contratante)/pedido/${r.id}`;
}

const IN_PROGRESS = new Set([
  "OPEN",
  "QUOTED",
  "ACCEPTED",
  "AWAITING_PAYMENT",
  "PAID",
  "IN_PROGRESS",
]);

/** A11 — Meus pedidos · histórico */
export default function PedidosScreen() {
  const [items, setItems] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<Tab>("todos");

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

  const filtered = useMemo(() => {
    if (tab === "concluidos") return items.filter((r) => r.status === "DONE");
    if (tab === "andamento") return items.filter((r) => IN_PROGRESS.has(r.status));
    return items;
  }, [items, tab]);

  if (loading) return <Loader />;

  return (
    <Screen>
      <Title>Meus pedidos</Title>
      <View style={{ flexDirection: "row", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
        <Chip label="Todos" active={tab === "todos"} onPress={() => setTab("todos")} />
        <Chip label="Em andamento" active={tab === "andamento"} onPress={() => setTab("andamento")} />
        <Chip label="Concluídos" active={tab === "concluidos"} onPress={() => setTab("concluidos")} />
      </View>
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
        {filtered.map((r) => {
          const short = r.id.replace(/-/g, "").slice(0, 4).toUpperCase();
          return (
            <Pressable key={r.id} onPress={() => router.push(openPath(r) as never)}>
              <Card>
                <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 8 }}>
                  <Text
                    style={{
                      fontFamily: fonts.bodySemi,
                      fontSize: 11,
                      letterSpacing: 1,
                      textTransform: "uppercase",
                      color: colors.muted,
                    }}
                  >
                    Pedido #{short}
                  </Text>
                  <StatusPill
                    label={requestStatusLabel(r.status)}
                    tone={requestStatusTone(r.status)}
                  />
                </View>
                <Text style={{ fontFamily: fonts.display, fontSize: 17, color: colors.ink }}>
                  {r.title || r.category_name}
                </Text>
                <Text style={{ fontFamily: fonts.body, color: colors.mutedDark, marginTop: 5, fontSize: 13 }}>
                  {r.neighborhood || "—"} · {urgencyLabel(r.urgency)}
                </Text>
              </Card>
            </Pressable>
          );
        })}
        {filtered.length === 0 && (
          <EmptyState title="Nenhum pedido" body="Publique um serviço a partir do Início." />
        )}
      </ScrollView>
    </Screen>
  );
}
