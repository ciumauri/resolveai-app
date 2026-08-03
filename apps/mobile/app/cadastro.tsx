import { useEffect, useState } from "react";
import { Alert, ScrollView } from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/lib/auth";
import { listCities, type City } from "@/lib/api";
import { Chip, Field, PrimaryButton, Screen, Subtitle, Title } from "@/components/ui";

export default function CadastroScreen() {
  const { register } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [cities, setCities] = useState<City[]>([]);
  const [cityId, setCityId] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    listCities()
      .then((c) => {
        setCities(c);
        if (c[0]) setCityId(c[0].id);
      })
      .catch(() => {});
  }, []);

  const onSubmit = async () => {
    setBusy(true);
    try {
      await register({
        email,
        password,
        role: "CONTRATANTE",
        city_id: cityId || undefined,
      });
      router.replace("/(contratante)");
    } catch (e) {
      Alert.alert("Erro", e instanceof Error ? e.message : "Falha no cadastro");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <ScrollView>
        <Title>Criar conta</Title>
        <Subtitle>Contratante — peça serviços em Foz.</Subtitle>
        <Field
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="E-mail"
          value={email}
          onChangeText={setEmail}
        />
        <Field secureTextEntry placeholder="Senha" value={password} onChangeText={setPassword} />
        <Subtitle>Cidade</Subtitle>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {cities.map((c) => (
            <Chip key={c.id} label={c.name} active={cityId === c.id} onPress={() => setCityId(c.id)} />
          ))}
        </ScrollView>
        <PrimaryButton label={busy ? "Criando…" : "Cadastrar"} onPress={onSubmit} disabled={busy} />
      </ScrollView>
    </Screen>
  );
}
