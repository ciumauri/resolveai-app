import { useCallback, useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { listMyRequests, type ServiceRequest } from "@/lib/api";
import { EmptyState, Loader, Screen, UnreadBadge } from "@/components/ui";
import { useSafeBottomPad } from "@/lib/safe-area";
import { useUnreadMessages } from "@/lib/unread";
import { colors, fonts, requestStatusLabel, urgencyLabel } from "@/lib/theme";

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

function statusTone(status: string): { bg: string; fg: string; label: string } {
  if (status === "DONE") return { bg: colors.forestBg, fg: colors.forest, label: "Concluído" };
  if (["PAID", "IN_PROGRESS", "AWAITING_PAYMENT", "QUOTED", "OPEN", "ACCEPTED"].includes(status)) {
    return { bg: "#FCF3D9", fg: colors.brandDark, label: requestStatusLabel(status) };
  }
  if (status === "CANCELED") return { bg: colors.sand, fg: colors.mutedDark, label: "Expirado" };
  return { bg: colors.sand, fg: colors.mutedDark, label: requestStatusLabel(status) };
}

/** A11 — Meus pedidos · histórico (hi-fi) */
export default function PedidosScreen() {
  const bottomPad = useSafeBottomPad(32);
  const [items, setItems] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const unread = useUnreadMessages();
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
      <Text
        style={{
          fontFamily: fonts.displayBlack,
          fontSize: 30,
          letterSpacing: -0.8,
          color: colors.ink,
          marginBottom: 14,
        }}
      >
        Meus pedidos
      </Text>

      <View style={{ flexDirection: "row", gap: 8, marginBottom: 14 }}>
        {(
          [
            ["todos", "Todos"],
            ["andamento", "Em andamento"],
            ["concluidos", "Concluídos"],
          ] as const
        ).map(([key, label]) => {
          const active = tab === key;
          return (
            <Pressable
              key={key}
              onPress={() => setTab(key)}
              style={{
                backgroundColor: active ? colors.ink : colors.white,
                borderWidth: 1,
                borderColor: active ? colors.ink : colors.border,
                borderRadius: 999,
                paddingVertical: 9,
                paddingHorizontal: 14,
              }}
            >
              <Text
                style={{
                  fontFamily: fonts.bodySemi,
                  fontSize: 13,
                  color: active ? colors.cream : colors.ink,
                }}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: bottomPad }}
        keyboardShouldPersistTaps="handled"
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
          const tone = statusTone(r.status);
          return (
            <Pressable
              key={r.id}
              onPress={() => router.push(openPath(r) as never)}
              style={{
                backgroundColor: colors.white,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 16,
                padding: 16,
                marginBottom: 10,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 10,
                }}
              >
                <Text
                  style={{
                    fontFamily: fonts.bodySemi,
                    fontSize: 12,
                    color: colors.muted,
                  }}
                >
                  #{short}
                </Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <UnreadBadge count={unread.by_request[r.id] ?? 0} />
                  <View
                    style={{
                      backgroundColor: tone.bg,
                      borderRadius: 8,
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: fonts.bodySemi,
                        fontSize: 11,
                        color: tone.fg,
                        textTransform: "uppercase",
                        letterSpacing: 0.6,
                      }}
                    >
                      {tone.label}
                    </Text>
                  </View>
                </View>
              </View>
              <Text style={{ fontFamily: fonts.display, fontSize: 17, color: colors.ink }}>
                {r.title || r.category_name}
              </Text>
              <Text
                style={{
                  fontFamily: fonts.body,
                  color: colors.mutedDark,
                  marginTop: 6,
                  fontSize: 13,
                }}
              >
                {r.category_name || "—"} · {r.neighborhood || "—"} · {urgencyLabel(r.urgency)}
                {r.quotes_count ? ` · ${r.quotes_count} orçamentos` : ""}
              </Text>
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
