import { useEffect, useState } from "react";
import { router } from "expo-router";
import { useAuth } from "@/lib/auth";
import { listCities, type City } from "@/lib/api";
import {
  AlertPopup,
  Chip,
  Field,
  PrimaryButton,
  Screen,
  Subtitle,
  Title,
} from "@/components/ui";

export default function CadastroScreen() {
  const { register } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [cities, setCities] = useState<City[]>([]);
  const [cityId, setCityId] = useState("");
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState<{ title: string; message: string } | null>(null);

  useEffect(() => {
    listCities()
      .then((c) => {
        setCities(c);
        if (c[0]) setCityId(c[0].id);
      })
      .catch(() => {});
  }, []);

  const onSubmit = async () => {
    if (!email.trim() || password.length < 6) {
      setAlert({
        title: "Dados incompletos",
        message: "Informe e-mail e senha com pelo menos 6 caracteres.",
      });
      return;
    }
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
      const msg = e instanceof Error ? e.message : "Falha no cadastro";
      setAlert({ title: "Erro no cadastro", message: msg });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll>
      <Title>Criar conta</Title>
      <Subtitle>Contratante — peça serviços em Foz.</Subtitle>
      <Field
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        placeholder="E-mail"
        value={email}
        onChangeText={setEmail}
      />
      <Field
        secureTextEntry
        placeholder="Senha (mín. 6)"
        value={password}
        onChangeText={setPassword}
      />
      <Subtitle>Cidade</Subtitle>
      <ViewChips cities={cities} cityId={cityId} setCityId={setCityId} />
      <PrimaryButton label={busy ? "Criando…" : "Cadastrar"} onPress={onSubmit} disabled={busy} />
      <AlertPopup
        visible={!!alert}
        title={alert?.title ?? ""}
        message={alert?.message ?? ""}
        onClose={() => setAlert(null)}
      />
    </Screen>
  );
}

function ViewChips({
  cities,
  cityId,
  setCityId,
}: {
  cities: City[];
  cityId: string;
  setCityId: (id: string) => void;
}) {
  return (
    <>
      {cities.map((c) => (
        <Chip key={c.id} label={c.name} active={cityId === c.id} onPress={() => setCityId(c.id)} />
      ))}
    </>
  );
}
