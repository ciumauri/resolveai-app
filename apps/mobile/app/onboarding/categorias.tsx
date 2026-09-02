import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  LayoutChangeEvent,
  PanResponder,
  Pressable,
  Text,
  View,
  type GestureResponderEvent,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { listCategories, setMyCategories, updatePrestadorProfile, type Category } from "@/lib/api";
import {
  RadiusMapPreview,
  resolveCurrentLocation,
  type MapCoords,
} from "@/components/radius-map";
import {
  BackHeader,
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
const RADIUS_MIN = 2;
const RADIUS_MAX = 20;

/** B8 — Categorias e área · 3 de 4 · slider + Google Maps */
export default function OnboardingCategorias() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const editOnly = mode === "edit";
  const [cats, setCats] = useState<Category[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [radiusKm, setRadiusKm] = useState(12);
  const [base, setBase] = useState("");
  const [days, setDays] = useState<string[]>(["seg", "ter", "qua", "qui", "sex"]);
  const [coords, setCoords] = useState<MapCoords | null>(null);
  const [locLoading, setLocLoading] = useState(true);
  const baseTouched = useRef(false);

  const locate = useCallback(async () => {
    setLocLoading(true);
    const res = await resolveCurrentLocation();
    setCoords(res.coords);
    if (res.baseLabel && !baseTouched.current) {
      setBase(res.baseLabel);
    } else if (!baseTouched.current && !res.fromGps) {
      setBase((b) => b || "Foz do Iguaçu");
    }
    setLocLoading(false);
  }, []);

  useEffect(() => {
    listCategories().then(setCats).catch(() => {});
    getOnboarding().then((s) => {
      if (!s) return;
      if (s.categoryIds?.length) setSelected(s.categoryIds);
      if (s.radiusKm) setRadiusKm(clampRadius(s.radiusKm));
      if (s.baseNeighborhood) {
        setBase(s.baseNeighborhood);
        baseTouched.current = true;
      }
      if (s.days?.length) setDays(s.days);
      if (s.baseLat != null && s.baseLng != null) {
        setCoords({ latitude: s.baseLat, longitude: s.baseLng });
        setLocLoading(false);
        return;
      }
    });
    locate();
  }, [locate]);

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
      baseLat: coords?.latitude,
      baseLng: coords?.longitude,
      days,
    });
    try {
      await updatePrestadorProfile({
        service_radius_km: radiusKm,
        base_lat: coords?.latitude,
        base_lng: coords?.longitude,
      });
    } catch {
      /* perfil público — segue o onboarding mesmo se a API falhar */
    }
    if (editOnly) {
      router.replace("/(prestador)/conta");
      return;
    }
    router.push("/onboarding/pix");
  };

  return (
    <Screen scroll>
      <BackHeader />
      {!editOnly ? <ProgressSteps step={3} total={4} /> : null}
      <Text style={{ fontFamily: fonts.bodySemi, fontSize: 11, color: colors.muted, letterSpacing: 1.2 }}>
        {editOnly ? "PERFIL" : "CADASTRO · 3 DE 4"}
      </Text>
      <Title>{editOnly ? "Categorias e área" : "O que você faz"}</Title>
      <Subtitle>
        {editOnly
          ? "Atualize até 3 categorias e o raio de atendimento."
          : "Escolha até 3 categorias e a área de atendimento."}
      </Subtitle>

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

      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12 }}>
        <Text
          style={{
            fontFamily: fonts.bodySemi,
            fontSize: 11,
            letterSpacing: 1.2,
            textTransform: "uppercase",
            color: colors.muted,
          }}
        >
          Até onde você atende
        </Text>
        <Text style={{ fontFamily: fonts.displayBlack, fontSize: 18, color: colors.ink }}>
          {radiusKm} km
        </Text>
      </View>
      <RadiusSlider value={radiusKm} onChange={setRadiusKm} />
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          marginTop: 10,
          marginBottom: spacing.md,
        }}
      >
        <Text style={{ fontFamily: fonts.body, fontSize: 12, color: colors.muted }}>{RADIUS_MIN} km</Text>
        <Text style={{ fontFamily: fonts.body, fontSize: 12, color: colors.muted }}>{RADIUS_MAX} km</Text>
      </View>

      <Label>Base</Label>
      <Field
        value={base}
        onChangeText={(t) => {
          baseTouched.current = true;
          setBase(t);
        }}
        placeholder="Bairro — cidade"
      />
      <RadiusMapPreview
        radiusKm={radiusKm}
        coords={coords}
        loading={locLoading}
        onRequestLocation={locate}
      />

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

      <PrimaryButton label={editOnly ? "Salvar" : "Continuar"} onPress={continueNext} />
    </Screen>
  );
}

function clampRadius(n: number) {
  return Math.max(RADIUS_MIN, Math.min(RADIUS_MAX, Math.round(n)));
}

/** Slider contínuo 2–20 km — alinhado ao hi-fi B8 */
function RadiusSlider({
  value,
  onChange,
}: {
  value: number;
  onChange: (km: number) => void;
}) {
  const trackRef = useRef<View>(null);
  const widthRef = useRef(0);
  const leftRef = useRef(0);
  const [width, setWidth] = useState(0);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const pct = (clampRadius(value) - RADIUS_MIN) / (RADIUS_MAX - RADIUS_MIN);

  const setFromPageX = (pageX: number) => {
    const w = widthRef.current;
    if (w <= 0) return;
    const ratio = Math.max(0, Math.min(1, (pageX - leftRef.current) / w));
    onChangeRef.current(clampRadius(RADIUS_MIN + ratio * (RADIUS_MAX - RADIUS_MIN)));
  };

  const measureThen = (pageX: number) => {
    trackRef.current?.measureInWindow((x, _y, w) => {
      leftRef.current = x;
      widthRef.current = w;
      setWidth(w);
      setFromPageX(pageX);
    });
  };

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (e: GestureResponderEvent) => measureThen(e.nativeEvent.pageX),
        onPanResponderMove: (e: GestureResponderEvent) => setFromPageX(e.nativeEvent.pageX),
      }),
    []
  );

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    widthRef.current = w;
    setWidth(w);
  };

  const thumbLeft = Math.max(0, Math.min(Math.max(width - 24, 0), pct * width - 12));

  return (
    <View
      ref={trackRef}
      onLayout={onLayout}
      {...pan.panHandlers}
      style={{ height: 28, justifyContent: "center" }}
      accessibilityRole="adjustable"
      accessibilityValue={{ min: RADIUS_MIN, max: RADIUS_MAX, now: value }}
      accessibilityLabel="Raio de atendimento em quilômetros"
    >
      <View
        style={{
          height: 8,
          borderRadius: 4,
          backgroundColor: colors.borderStrong,
          borderWidth: 1,
          borderColor: "#C5D4BE",
          overflow: "hidden",
        }}
      >
        <View
          style={{
            width: `${pct * 100}%`,
            height: "100%",
            backgroundColor: colors.brand,
            borderRadius: 4,
          }}
        />
      </View>
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: thumbLeft,
          width: 24,
          height: 24,
          borderRadius: 12,
          backgroundColor: colors.white,
          borderWidth: 2,
          borderColor: colors.ink,
        }}
      />
    </View>
  );
}
