import { useCallback, useState } from "react";
import { Pressable, RefreshControl, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import {
  listCategories,
  listCities,
  listMyRequests,
  type Category,
  type City,
  type ServiceRequest,
} from "@/lib/api";
import {
  BrandMark,
  Card,
  Chip,
  EmptyState,
  Loader,
  Screen,
  StatusPill,
  Subtitle,
  Title,
} from "@/components/ui";
import { colors, fonts, requestStatusLabel, spacing } from "@/lib/theme";

/** A2 — Home · categorias */
export default function ContratanteHome() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [cityId, setCityId] = useState("");
  const [ongoing, setOngoing] = useState<ServiceRequest | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const [cats, cts, mine] = await Promise.all([
      listCategories(),
      listCities(),
      listMyRequests().catch(() => [] as ServiceRequest[]),
    ]);
    setCategories(cats);
    setCities(cts);
    if (!cityId && cts[0]) setCityId(cts[0].id);
    const open = mine.find((r) =>
      ["OPEN", "QUOTED", "AWAITING_PAYMENT", "IN_PROGRESS", "PAID"].includes(r.status)
    );
    setOngoing(open || null);
  };

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load()
        .catch(() => {})
        .finally(() => setLoading(false));
    }, [])
  );

  if (loading) return <Loader />;

  return (
    <Screen scroll>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <BrandMark />
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: spacing.sm }}>
        {cities.map((c) => (
          <Chip key={c.id} label={c.name} active={cityId === c.id} onPress={() => setCityId(c.id)} />
        ))}
      </View>

      {ongoing ? (
        <Pressable onPress={() => router.push(`/(contratante)/pedido/${ongoing.id}`)}>
          <Card ink>
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 11, color: colors.cream + "99" }}>
              EM ANDAMENTO
            </Text>
            <Text
              style={{
                fontFamily: fonts.display,
                fontSize: 18,
                color: colors.cream,
                marginTop: 6,
              }}
            >
              {ongoing.title || ongoing.category_name || "Seu pedido"}
            </Text>
            <Text style={{ color: colors.cream + "A6", marginTop: 4, fontFamily: fonts.body }}>
              {ongoing.quotes_count || 0} orçamentos · {requestStatusLabel(ongoing.status)}
            </Text>
          </Card>
        </Pressable>
      ) : null}

      <Title>O que você precisa?</Title>
      <Subtitle>Escolha a categoria — notificamos prestadores da cidade.</Subtitle>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {categories.map((c) => (
          <Pressable
            key={c.id}
            onPress={() =>
              router.push({
                pathname: "/(contratante)/descrever",
                params: { categoryId: c.id, cityId },
              })
            }
            style={{ width: "47%" }}
          >
            <Card style={{ minHeight: 96, justifyContent: "space-between" }}>
              <Text style={{ fontFamily: fonts.display, fontSize: 16, color: colors.ink }}>
                {c.name}
              </Text>
              <StatusPill label="Ativo" tone="ok" />
            </Card>
          </Pressable>
        ))}
      </View>
      {categories.length === 0 && (
        <EmptyState title="Sem categorias" body="Cadastre categorias no painel admin." />
      )}
    </Screen>
  );
}
