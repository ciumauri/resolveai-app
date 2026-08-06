import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {
  createServiceRequest,
  listCategories,
  listCities,
  type Category,
  type City,
} from "@/lib/api";
import { listAddresses, type SavedAddress } from "@/lib/account";
import {
  AlertPopup,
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
import { colors, fonts, radius, spacing } from "@/lib/theme";

/** A3 — Descrever o serviço */
export default function DescreverScreen() {
  const { categoryId, cityId: cityParam } = useLocalSearchParams<{
    categoryId?: string;
    cityId?: string;
  }>();
  const [cities, setCities] = useState<City[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [cityId, setCityId] = useState(cityParam || "");
  const [catId, setCatId] = useState(categoryId || "");
  const [title, setTitle] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [urgency, setUrgency] = useState("TODAY");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState<{ title: string; message: string } | null>(null);

  useEffect(() => {
    Promise.all([listCities(), listCategories(), listAddresses()])
      .then(([c, cat, addrs]) => {
        setCities(c);
        setCategories(cat);
        setSavedAddresses(addrs);
        if (!cityId && c[0]) setCityId(c[0].id);
        if (!catId && cat[0]) setCatId(cat[0].id);
      })
      .catch((e) => {
        setAlert({
          title: "Erro ao carregar",
          message: e instanceof Error ? e.message : "Não foi possível carregar cidades/categorias.",
        });
      });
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
      });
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
      <ProgressSteps step={2} total={3} />
      <Title>{catName}</Title>
      <Subtitle>Etapa 2 de 3 — descreva o problema com clareza.</Subtitle>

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

      <Label>Fotos (opcional)</Label>
      <Pressable
        onPress={() =>
          setAlert({
            title: "Em breve",
            message: "Upload de fotos chega na próxima versão.",
          })
        }
        style={{
          borderWidth: 1.5,
          borderColor: colors.border,
          borderStyle: "dashed",
          borderRadius: radius.md,
          height: 88,
          alignItems: "center",
          justifyContent: "center",
          marginBottom: spacing.md,
          backgroundColor: colors.white,
        }}
      >
        <Text style={{ fontFamily: fonts.bodySemi, color: colors.muted, fontSize: 28 }}>+</Text>
        <Text style={{ fontFamily: fonts.body, color: colors.muted, fontSize: 12 }}>Em breve</Text>
      </Pressable>

      <Label>Bairro</Label>
      <Field placeholder="Centro" value={neighborhood} onChangeText={setNeighborhood} />

      <Label>Endereço</Label>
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
      <Field placeholder="Rua, número, complemento" value={address} onChangeText={setAddress} />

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
