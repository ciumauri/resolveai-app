import { useCallback, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { listMyJobs } from "@/lib/api";
import {
  Card,
  EmptyState,
  Loader,
  Screen,
  StatusPill,
  Subtitle,
  Title,
} from "@/components/ui";
import { brl, colors, fonts, paymentStatusLabel, paymentStatusTone } from "@/lib/theme";

/** Meus jobs — aceitos / pagos (não o feed aberto) */
export default function JobsScreen() {
  const [items, setItems] = useState<
    Awaited<ReturnType<typeof listMyJobs>>["items"]
  >([]);
  const [loading, setLoading] = useState(true);

  const load = () =>
    listMyJobs()
      .then((r) => setItems(r.items))
      .catch(() => {})
      .finally(() => setLoading(false));

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [])
  );

  if (loading) return <Loader />;

  return (
    <Screen>
      <Title>Meus jobs</Title>
      <Subtitle>Pedidos em que você foi escolhido.</Subtitle>
      <ScrollView refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
        {items.map((j) => (
          <Pressable key={j.id} onPress={() => router.push(`/(prestador)/job/${j.request_id}`)}>
            <Card>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ fontFamily: fonts.display, fontSize: 16, color: colors.ink, flex: 1 }}>
                  {j.title || "Serviço"}
                </Text>
                <StatusPill
                  label={paymentStatusLabel(j.payment_status)}
                  tone={paymentStatusTone(j.payment_status)}
                />              </View>
              <Text style={{ fontFamily: fonts.body, color: colors.muted, marginTop: 6 }}>
                {j.neighborhood || j.address_text || "—"}
              </Text>
              <Text style={{ fontFamily: fonts.bodySemi, color: colors.forest, marginTop: 8 }}>
                Você recebe {brl(j.provider_net)}
              </Text>
            </Card>
          </Pressable>
        ))}
        {items.length === 0 && (
          <EmptyState
            title="Nenhum job ainda"
            body="Quando um orçamento seu for aceito, ele aparece aqui."
          />
        )}
      </ScrollView>
    </Screen>
  );
}
