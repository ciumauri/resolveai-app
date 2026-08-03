import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text } from "react-native";
import { router } from "expo-router";
import { listCategories, type Category } from "@/lib/api";
import { BrandMark, Card, Loader, Screen, Subtitle, Title } from "@/components/ui";
import { colors } from "@/lib/theme";

/** A2 — Home categorias */
export default function ContratanteHome() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listCategories()
      .then(setCategories)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader />;

  return (
    <Screen>
      <BrandMark />
      <Subtitle>O que você precisa resolver hoje?</Subtitle>
      <ScrollView>
        {categories.map((c) => (
          <Pressable
            key={c.id}
            onPress={() =>
              router.push({ pathname: "/(contratante)/descrever", params: { categoryId: c.id } })
            }
          >
            <Card>
              <Title>{c.name}</Title>
              {c.description ? <Text style={{ color: colors.muted }}>{c.description}</Text> : null}
            </Card>
          </Pressable>
        ))}
      </ScrollView>
    </Screen>
  );
}
