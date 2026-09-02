import { useCallback, useRef, useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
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
import { matchCityId, resolveServiceAddress } from "@/components/radius-map-shared";
import { Loader, Screen } from "@/components/ui";
import { initialsFromName } from "@/lib/names";
import { useSafeBottomPad } from "@/lib/safe-area";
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
  limpeza: "🧹",
  diarista: "🧹",
};

/** A2 — Home · categorias (hi-fi) */
export default function ContratanteHome() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [cityId, setCityId] = useState("");
  const [ongoing, setOngoing] = useState<ServiceRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [citySheetOpen, setCitySheetOpen] = useState(false);
  const cityManualRef = useRef(false);
  const cityDetectedRef = useRef(false);
  const cityIdRef = useRef("");
  cityIdRef.current = cityId;
  const sheetPadBottom = useSafeBottomPad(24);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        const firstPaint = !cityIdRef.current;
        if (firstPaint) setLoading(true);
        try {
          const [cats, cts, mine] = await Promise.all([
            listCategories(),
            listCities(),
            listMyRequests().catch(() => [] as ServiceRequest[]),
          ]);
          if (cancelled) return;
          setCategories(cats.filter((c) => c.active !== false));
          setCities(cts);
          const open = mine.find((r) =>
            ["OPEN", "QUOTED", "AWAITING_PAYMENT", "IN_PROGRESS", "PAID"].includes(r.status)
          );
          setOngoing(open || null);

          if (!cityIdRef.current) {
            const fromProfile =
              user?.city_id && cts.some((c) => c.id === user.city_id) ? user.city_id : null;
            const provisional = fromProfile || cts[0]?.id || "";
            if (provisional) {
              cityIdRef.current = provisional;
              setCityId(provisional);
            }
          }

          setLoading(false);

          if (!cityManualRef.current && !cityDetectedRef.current) {
            try {
              const loc = await resolveServiceAddress();
              if (cancelled || cityManualRef.current) return;
              const matched = matchCityId(cts, loc.cityName);
              if (matched) {
                cityIdRef.current = matched;
                setCityId(matched);
              }
            } catch {
              /* mantém cidade provisória */
            } finally {
              if (!cancelled) cityDetectedRef.current = true;
            }
          }
        } catch {
          if (!cancelled) setLoading(false);
        }
      })();
      return () => {
        cancelled = true;
        setLoading(false);
      };
    }, [user?.city_id])
  );

  if (loading) return <Loader />;

  const city = cities.find((c) => c.id === cityId) || cities[0];
  const initials = initialsFromName(user?.full_name || user?.email);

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
            if (cities.length === 0) return;
            setCitySheetOpen(true);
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
            {city?.name || "Foz do Iguaçu"} {cities.length > 0 ? "▾" : ""}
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
                  params: {
                    categoryId: c.id,
                    cityId: cityId || city?.id,
                    /** Novo rascunho a cada toque — limpa título/fotos do pedido anterior. */
                    draft: String(Date.now()),
                  },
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

      <Modal
        visible={citySheetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setCitySheetOpen(false)}
      >
        <Pressable
          style={{ flex: 1, backgroundColor: "rgba(22,19,15,0.45)", justifyContent: "flex-end" }}
          onPress={() => setCitySheetOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{
              backgroundColor: colors.cream,
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              paddingTop: 20,
              paddingHorizontal: 22,
              paddingBottom: sheetPadBottom,
              maxHeight: "70%",
            }}
          >
            <Text style={{ fontFamily: fonts.display, fontSize: 22, color: colors.ink, marginBottom: 6 }}>
              Escolher cidade
            </Text>
            <Text
              style={{
                fontFamily: fonts.body,
                fontSize: 14,
                color: colors.mutedDark,
                marginBottom: 16,
                lineHeight: 20,
              }}
            >
              Mostramos categorias e prestadores da cidade selecionada.
            </Text>
            {cities.map((c) => {
              const active = c.id === (cityId || city?.id);
              return (
                <Pressable
                  key={c.id}
                  onPress={() => {
                    cityManualRef.current = true;
                    cityIdRef.current = c.id;
                    setCityId(c.id);
                    setCitySheetOpen(false);
                  }}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    backgroundColor: active ? colors.ink : colors.white,
                    borderWidth: 1.5,
                    borderColor: active ? colors.ink : colors.border,
                    borderRadius: 14,
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    marginBottom: 10,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: fonts.display,
                      fontSize: 16,
                      color: active ? colors.cream : colors.ink,
                    }}
                  >
                    {c.name}
                  </Text>
                  {active ? (
                    <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: colors.brand }}>
                      Atual
                    </Text>
                  ) : null}
                </Pressable>
              );
            })}
            {cities.length === 0 ? (
              <Text style={{ fontFamily: fonts.body, color: colors.muted, marginBottom: 8 }}>
                Nenhuma cidade ativa no momento.
              </Text>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}
