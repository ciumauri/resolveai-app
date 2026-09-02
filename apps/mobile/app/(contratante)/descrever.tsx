import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {
  createServiceRequest,
  listCategories,
  listCities,
  uploadRequestPhoto,
  type Category,
  type City,
} from "@/lib/api";
import { listAddresses, type SavedAddress } from "@/lib/account";
import { matchCityId, resolveServiceAddress } from "@/components/radius-map-shared";
import { PhotoPickerRow } from "@/components/photos";
import {
  AlertPopup,
  BackHeader,
  Chip,
  EmptyState,
  Field,
  Label,
  PrimaryButton,
  ProgressSteps,
  Screen,
  Subtitle,
  Title,
  UrgencySegment,
} from "@/components/ui";
import { colors, fonts, spacing } from "@/lib/theme";

/** Expo Router pode devolver string | string[] nos params. */
function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

/** A3 — Descrever o serviço (GPS preenche rua, bairro e cidade) */
export default function DescreverScreen() {
  const params = useLocalSearchParams<{
    categoryId?: string | string[];
    cityId?: string | string[];
    draft?: string | string[];
  }>();
  const categoryId = firstParam(params.categoryId);
  const cityParam = firstParam(params.cityId);
  const draftKey = firstParam(params.draft);
  const [cities, setCities] = useState<City[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [cityId, setCityId] = useState(cityParam);
  const [catId, setCatId] = useState(categoryId);
  const [title, setTitle] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [urgency, setUrgency] = useState("TODAY");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationHint, setLocationHint] = useState<string | null>(null);
  const [alert, setAlert] = useState<{ title: string; message: string } | null>(null);
  const [gpsCoords, setGpsCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [gpsFromDevice, setGpsFromDevice] = useState(false);

  const resetDraftFields = useCallback(() => {
    setTitle("");
    setDescription("");
    setPhotos([]);
    setUrgency("TODAY");
    setAlert(null);
    setBusy(false);
  }, []);

  /** Aba reutiliza a tela — novo draft da home limpa o formulário do pedido anterior. */
  useEffect(() => {
    if (!draftKey) return;
    if (categoryId) setCatId(categoryId);
    if (cityParam) setCityId(cityParam);
    resetDraftFields();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só limpa em novo draft da home
  }, [draftKey, resetDraftFields]);

  useEffect(() => {
    if (categoryId) setCatId(categoryId);
  }, [categoryId]);

  useEffect(() => {
    if (cityParam) setCityId(cityParam);
  }, [cityParam]);

  const applyGps = useCallback(
    async (cityList: City[], opts?: { force?: boolean }) => {
      setLocating(true);
      try {
        const loc = await resolveServiceAddress();
        /** Só grava lat/lng real — fallback da cidade não deve ativar filtro de raio no matching. */
        if (loc.fromGps && loc.coords) {
          setGpsCoords(loc.coords);
          setGpsFromDevice(true);
        } else {
          setGpsCoords(null);
          setGpsFromDevice(false);
        }
        if (!loc.fromGps) {
          setLocationHint("Permissão de localização negada — preencha o endereço manualmente.");
          return;
        }
        if (loc.street && (opts?.force || !address.trim())) {
          setAddress(loc.street);
        }
        if (loc.neighborhood && (opts?.force || !neighborhood.trim())) {
          setNeighborhood(loc.neighborhood);
        }
        const matched = matchCityId(cityList, loc.cityName);
        if (matched && (opts?.force || !cityParam)) {
          setCityId(matched);
        } else if (loc.cityName && !matched) {
          setLocationHint(
            `GPS: ${loc.cityName}. Selecione a cidade ativa mais próxima na lista.`
          );
        }
        if (loc.street || loc.neighborhood) {
          setLocationHint(
            `Localização detectada${loc.cityName ? ` · ${loc.cityName}` : ""}${
              loc.neighborhood ? ` · ${loc.neighborhood}` : ""
            }`
          );
        }
      } catch {
        setGpsCoords(null);
        setGpsFromDevice(false);
        setLocationHint("Não foi possível obter a localização.");
      } finally {
        setLocating(false);
      }
    },
    [address, neighborhood, cityParam]
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [c, cat, addrs] = await Promise.all([
          listCities(),
          listCategories(),
          listAddresses(),
        ]);
        if (cancelled) return;
        const activeCats = cat.filter((item) => item.active !== false);
        setCities(c);
        setCategories(activeCats);
        setSavedAddresses(addrs);
        setCityId((prev) => cityParam || prev || c[0]?.id || "");
        setCatId((prev) => {
          if (categoryId && activeCats.some((item) => item.id === categoryId)) {
            return categoryId;
          }
          if (prev && activeCats.some((item) => item.id === prev)) return prev;
          return activeCats[0]?.id || "";
        });
        await applyGps(c);
      } catch (e) {
        if (cancelled) return;
        setAlert({
          title: "Erro ao carregar",
          message: e instanceof Error ? e.message : "Não foi possível carregar cidades/categorias.",
        });
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount once; params sync via effects acima
  }, []);

  const catName = categories.find((c) => c.id === catId)?.name || "Serviço";

  const onSubmit = async () => {
    if (!cityId || !catId) {
      setAlert({
        title: "Complete o pedido",
        message: "Selecione cidade e categoria antes de publicar.",
      });
      return;
    }
    if (description.trim().length < 10) {
      setAlert({
        title: "Complete o pedido",
        message: "Descreva o problema com pelo menos 10 caracteres.",
      });
      return;
    }
    if (address.trim().length < 5) {
      setAlert({
        title: "Complete o pedido",
        message: "Informe o endereço completo (rua, número, complemento).",
      });
      return;
    }
    setBusy(true);
    try {
      const req = await createServiceRequest({
        city_id: cityId,
        category_id: catId,
        address_text: address,
        description,
        title: title || undefined,
        neighborhood: neighborhood || undefined,
        urgency,
        lat: gpsFromDevice ? gpsCoords?.latitude : undefined,
        lng: gpsFromDevice ? gpsCoords?.longitude : undefined,
      });
      for (const uri of photos) {
        try {
          await uploadRequestPhoto(req.id, uri, "REQUEST");
        } catch {
          /* pedido já criado — segue */
        }
      }
      resetDraftFields();
      router.replace(`/(contratante)/pedido/${req.id}`);
    } catch (e) {
      setAlert({
        title: "Não foi possível publicar",
        message: e instanceof Error ? e.message : "Falha ao criar o pedido.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll>
      <BackHeader overline="Etapa 2 de 3" title={catName} />
      <ProgressSteps step={2} total={3} />
      <Subtitle>Descreva o problema com clareza.</Subtitle>

      <Label>Categoria</Label>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {categories.map((c) => (
          <Chip key={c.id} label={c.name} active={catId === c.id} onPress={() => setCatId(c.id)} />
        ))}
      </View>

      <Label>Título (opcional)</Label>
      <Field placeholder="Ex.: Vazamento na pia" value={title} onChangeText={setTitle} />

      <Label>O que aconteceu?</Label>
      <Field
        placeholder="Descreva o problema…"
        value={description}
        onChangeText={setDescription}
        multiline
        numberOfLines={5}
        style={{ minHeight: 120, textAlignVertical: "top" }}
      />

      <PhotoPickerRow uris={photos} onChange={setPhotos} max={4} label="Fotos (opcional)" />

      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 8,
        }}
      >
        <Label>Endereço</Label>
        <Pressable
          onPress={() => applyGps(cities, { force: true })}
          disabled={locating}
          style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
        >
          {locating ? <ActivityIndicator size="small" color={colors.brand} /> : null}
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: colors.brandDark }}>
            {locating ? "Localizando…" : "Usar minha localização"}
          </Text>
        </Pressable>
      </View>
      {locationHint ? (
        <Text
          style={{
            fontFamily: fonts.body,
            fontSize: 13,
            color: colors.mutedDark,
            marginBottom: spacing.sm,
            lineHeight: 18,
          }}
        >
          {locationHint}
        </Text>
      ) : null}

      <Label>Bairro</Label>
      <Field placeholder="Centro" value={neighborhood} onChangeText={setNeighborhood} />

      {savedAddresses.length > 0 ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 8 }}>
          {savedAddresses.map((a) => (
            <Chip
              key={a.id}
              label={a.label}
              active={address === a.address_text}
              onPress={() => {
                setAddress(a.address_text);
                if (a.neighborhood) setNeighborhood(a.neighborhood);
              }}
            />
          ))}
        </View>
      ) : null}
      <Field
        placeholder="Rua, número, complemento"
        value={address}
        onChangeText={setAddress}
        style={{ borderWidth: 2, borderColor: colors.ink, borderRadius: 14 }}
      />

      <Label>Urgência</Label>
      <UrgencySegment value={urgency} onChange={setUrgency} />

      <Label>Cidade</Label>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {cities.map((c) => (
          <Chip key={c.id} label={c.name} active={cityId === c.id} onPress={() => setCityId(c.id)} />
        ))}
      </View>
      {cities.length === 0 && <EmptyState title="Sem cidades ativas" />}

      <PrimaryButton
        label={busy ? "Publicando…" : "Publicar pedido"}
        onPress={onSubmit}
        disabled={busy}
      />

      <AlertPopup
        visible={!!alert}
        title={alert?.title ?? ""}
        message={alert?.message ?? ""}
        onClose={() => setAlert(null)}
      />
    </Screen>
  );
}
