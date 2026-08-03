import { useEffect, useState } from "react";
import { Alert, ScrollView, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {
  createServiceRequest,
  listCategories,
  listCities,
  type Category,
  type City,
} from "@/lib/api";
import { Chip, Field, PrimaryButton, Screen, Subtitle, Title } from "@/components/ui";

/** A3 — Descrever pedido */
export default function DescreverScreen() {
  const { categoryId } = useLocalSearchParams<{ categoryId?: string }>();
  const [cities, setCities] = useState<City[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [cityId, setCityId] = useState("");
  const [catId, setCatId] = useState(categoryId || "");
  const [title, setTitle] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [urgency, setUrgency] = useState<"TODAY" | "THIS_WEEK" | "FLEX">("FLEX");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([listCities(), listCategories()]).then(([c, cat]) => {
      setCities(c);
      setCategories(cat);
      if (c[0]) setCityId(c[0].id);
      if (!catId && cat[0]) setCatId(cat[0].id);
    });
  }, []);

  const onSubmit = async () => {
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
      Alert.alert("Erro", e instanceof Error ? e.message : "Falha");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <ScrollView>
        <Title>Descrever</Title>
        <Subtitle>Conte o que precisa — vamos notificar prestadores da cidade.</Subtitle>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {categories.map((c) => (
            <Chip key={c.id} label={c.name} active={catId === c.id} onPress={() => setCatId(c.id)} />
          ))}
        </ScrollView>
        <Field placeholder="Título (opcional)" value={title} onChangeText={setTitle} />
        <Field placeholder="Bairro" value={neighborhood} onChangeText={setNeighborhood} />
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          {(
            [
              ["TODAY", "Hoje"],
              ["THIS_WEEK", "Semana"],
              ["FLEX", "Flex"],
            ] as const
          ).map(([v, l]) => (
            <Chip key={v} label={l} active={urgency === v} onPress={() => setUrgency(v)} />
          ))}
        </View>
        <Field placeholder="Endereço" value={address} onChangeText={setAddress} />
        <Field
          placeholder="Descrição detalhada"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
          style={{ minHeight: 100, textAlignVertical: "top" }}
        />
        <ScrollView horizontal>
          {cities.map((c) => (
            <Chip key={c.id} label={c.name} active={cityId === c.id} onPress={() => setCityId(c.id)} />
          ))}
        </ScrollView>
        <PrimaryButton label={busy ? "Publicando…" : "Publicar"} onPress={onSubmit} disabled={busy} />
      </ScrollView>
    </Screen>
  );
}
