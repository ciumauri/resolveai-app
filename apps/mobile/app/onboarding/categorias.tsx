import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { listCategories, setMyCategories, type Category } from "@/lib/api";
import {
  Chip,
  Field,
  Label,
  PrimaryButton,
  ProgressSteps,
  Screen,
  Subtitle,
  Title,
} from "@/components/ui";
import { getOnboarding, saveOnboarding } from "@/lib/onboarding";
import { colors, fonts, spacing } from "@/lib/theme";

const DAYS = ["S", "T", "Q", "Q", "S", "S", "D"];
const DAY_KEYS = ["seg", "ter", "qua", "qui", "sex", "sab", "dom"];

/** B8 — Categorias e área · 3 de 4 */
export default function OnboardingCategorias() {
  const [cats, setCats] = useState<Category[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [radiusKm, setRadiusKm] = useState(12);
  const [base, setBase] = useState("Foz do Iguaçu");
  const [days, setDays] = useState<string[]>(["seg", "ter", "qua", "qui", "sex"]);

  useEffect(() => {
    listCategories().then(setCats).catch(() => {});
    getOnboarding().then((s) => {
      if (!s) return;
      if (s.categoryIds?.length) setSelected(s.categoryIds);
      if (s.radiusKm) setRadiusKm(s.radiusKm);
      if (s.baseNeighborhood) setBase(s.baseNeighborhood);
      if (s.days?.length) setDays(s.days);
    });
  }, []);

  const toggleCat = (id: string) => {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  const toggleDay = (key: string) => {
    setDays((prev) => (prev.includes(key) ? prev.filter((d) => d !== key) : [...prev, key]));
  };

  const continueNext = async () => {
    if (selected.length) {
      try {
        await setMyCategories(selected);
      } catch {
        /* KYC shell — segue mesmo se API falhar */
      }
    }
    await saveOnboarding({
      step: "pix",
      categoryIds: selected,
      radiusKm,
      baseNeighborhood: base,
      days,
    });
    router.push("/onboarding/pix");
  };

  return (
    <Screen scroll>
      <ProgressSteps step={3} total={4} />
      <Text style={{ fontFamily: fonts.bodySemi, fontSize: 11, color: colors.muted, letterSpacing: 1.2 }}>
        CADASTRO · 3 DE 4
      </Text>
      <Title>O que você faz</Title>
      <Subtitle>Escolha até 3 categorias e a área de atendimento.</Subtitle>

      <Label>Categorias (até 3)</Label>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: spacing.md }}>
        {cats.map((c) => (
          <Chip
            key={c.id}
            label={c.name}
            active={selected.includes(c.id)}
            onPress={() => toggleCat(c.id)}
          />
        ))}
      </View>

      <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 8 }}>
        <Label>Até onde você atende</Label>
        <Text style={{ fontFamily: fonts.display, fontSize: 18 }}>{radiusKm} km</Text>
      </View>
      <View style={{ flexDirection: "row", gap: 8, marginBottom: spacing.md }}>
        {[5, 10, 12, 15, 20].map((km) => (
          <Chip key={km} label={`${km} km`} active={radiusKm === km} onPress={() => setRadiusKm(km)} />
        ))}
      </View>

      <Label>Base</Label>
      <Field value={base} onChangeText={setBase} placeholder="Bairro — cidade" />

      <Label>Dias que você atende</Label>
      <View style={{ flexDirection: "row", gap: 6, marginBottom: spacing.lg }}>
        {DAYS.map((label, i) => {
          const key = DAY_KEYS[i];
          const active = days.includes(key);
          return (
            <Pressable
              key={`${key}-${i}`}
              onPress={() => toggleDay(key)}
              style={{
                flex: 1,
                alignItems: "center",
                paddingVertical: 11,
                borderRadius: 9,
                backgroundColor: active ? colors.ink : colors.white,
                borderWidth: active ? 0 : 1,
                borderColor: colors.border,
              }}
            >
              <Text
                style={{
                  fontFamily: fonts.bodySemi,
                  fontSize: 13,
                  color: active ? colors.cream : colors.muted,
                }}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <PrimaryButton label="Continuar" onPress={continueNext} />
    </Screen>
  );
}
