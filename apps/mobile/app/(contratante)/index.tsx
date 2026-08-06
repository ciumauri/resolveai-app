import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useAuth } from "@/lib/auth";
import {
  listCategories,
  listCities,
  listMyRequests,
  type Category,
  type City,
  type ServiceRequest,
} from "@/lib/api";
import { Loader, Screen } from "@/components/ui";
import { colors, fonts, requestStatusLabel, spacing } from "@/lib/theme";

const CAT_ICON: Record<string, string> = {
  hidraulica: "🔧",
  eletrica: "⚡",
  pintura: "🎨",
  alvenaria: "🧱",
  montagem: "🛠",
  "ar-condicionado": "❄",
  climatizacao: "❄",
  marcenaria: "🪚",
  jardinagem: "🌿",
  pedreiro: "🧱",
};

/** A2 — Home · categorias (hi-fi) */
export default function ContratanteHome() {
  const { user } = useAuth();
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
    setCategories(cats.filter((c) => c.active !== false));
    setCities(cts);
    const nextCity = cityId || cts[0]?.id || "";
    if (!cityId && cts[0]) setCityId(cts[0].id);
    const open = mine.find((r) =>
      ["OPEN", "QUOTED", "AWAITING_PAYMENT", "IN_PROGRESS", "PAID"].includes(r.status)
    );
    setOngoing(open || null);
    return nextCity;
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

  const city = cities.find((c) => c.id === cityId) || cities[0];
  const initials = (user?.full_name || user?.email || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  return (
    <Screen scroll>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: spacing.md,
        }}
      >
        <Pressable
          onPress={() => {
            if (cities.length < 2) return;
            const idx = cities.findIndex((c) => c.id === cityId);
            const next = cities[(idx + 1) % cities.length];
            if (next) setCityId(next.id);
          }}
        >
          <Text
            style={{
              fontFamily: fonts.bodySemi,
              fontSize: 11,
              letterSpacing: 1.2,
              textTransform: "uppercase",
              color: colors.muted,
            }}
          >
            Cidade
          </Text>
          <Text style={{ fontFamily: fonts.display, fontSize: 18, color: colors.ink, marginTop: 2 }}>
            {city?.name || "Foz do Iguaçu"} {cities.length > 1 ? "▾" : ""}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => router.push("/(contratante)/conta")}
          style={{
            width: 42,
            height: 42,
            borderRadius: 21,
            backgroundColor: colors.ink,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontFamily: fonts.displayBlack, fontSize: 14, color: colors.cream }}>
            {initials}
          </Text>
        </Pressable>
      </View>

      {ongoing ? (
        <Pressable
          onPress={() => router.push(`/(contratante)/pedido/${ongoing.id}`)}
          style={{
            backgroundColor: colors.ink,
            borderRadius: 16,
            padding: 18,
            marginBottom: spacing.md,
          }}
        >
          <Text
            style={{
              fontFamily: fonts.bodySemi,
              fontSize: 11,
              letterSpacing: 1.2,
              color: colors.brand,
            }}
          >
            EM ANDAMENTO
          </Text>
          <Text
            style={{
              fontFamily: fonts.display,
              fontSize: 18,
              color: colors.cream,
              marginTop: 8,
            }}
          >
            {ongoing.title || ongoing.category_name || "Seu pedido"}
          </Text>
          <Text style={{ color: colors.cream + "A6", marginTop: 6, fontFamily: fonts.body, fontSize: 14 }}>
            {ongoing.quotes_count || 0} orçamentos recebidos · {requestStatusLabel(ongoing.status)}
          </Text>
        </Pressable>
      ) : null}

      <Text
        style={{
          fontFamily: fonts.displayBlack,
          fontSize: 28,
          letterSpacing: -0.8,
          color: colors.ink,
          marginBottom: 6,
        }}
      >
        O que você precisa?
      </Text>
      <Text
        style={{
          fontFamily: fonts.body,
          fontSize: 15,
          color: colors.mutedDark,
          marginBottom: spacing.md,
          lineHeight: 22,
        }}
      >
        Escolha a categoria — avisamos os prestadores da cidade.
      </Text>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {categories.map((c) => {
          const count = c.prestadores_count ?? 0;
          const icon = CAT_ICON[c.slug] || "•";
          return (
            <Pressable
              key={c.id}
              onPress={() =>
                router.push({
                  pathname: "/(contratante)/descrever",
                  params: { categoryId: c.id, cityId: cityId || city?.id },
                })
              }
              style={{
                width: "47%",
                backgroundColor: colors.white,
                borderWidth: 1.5,
                borderColor: colors.border,
                borderRadius: 16,
                padding: 16,
                minHeight: 110,
                justifyContent: "space-between",
              }}
            >
              <Text style={{ fontSize: 22 }}>{icon}</Text>
              <View>
                <Text style={{ fontFamily: fonts.display, fontSize: 16, color: colors.ink }}>
                  {c.name}
                </Text>
                <Text style={{ fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginTop: 4 }}>
                  {count} {count === 1 ? "prestador" : "prestadores"}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      {categories.length === 0 ? (
        <Text style={{ fontFamily: fonts.body, color: colors.muted, marginTop: 20 }}>
          Sem categorias — cadastre no painel admin.
        </Text>
      ) : null}
    </Screen>
  );
}
