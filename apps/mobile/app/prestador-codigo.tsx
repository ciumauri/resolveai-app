import { useEffect, useState } from "react";
import { Alert, Linking, View } from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/lib/auth";
import { listCities, type City } from "@/lib/api";
import { Field, PrimaryButton, Screen, Subtitle, Title } from "@/components/ui";

/** B1 — Código de indicação do prestador */
export default function PrestadorCodigoScreen() {
  const { register, user } = useAuth();
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [cityId, setCityId] = useState("");
  const [busy, setBusy] = useState(false);
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    if (user?.role === "PRESTADOR" || user?.role === "GERENTE") router.replace("/(prestador)");
  }, [user]);

  useEffect(() => {
    listCities()
      .then((c: City[]) => {
        if (c[0]) setCityId(c[0].id);
      })
      .catch(() => {});
  }, []);

  const onSubmit = async () => {
    if (!code.trim()) {
      setInvalid(true);
      return;
    }
    setBusy(true);
    setInvalid(false);
    try {
      await register({
        email,
        password,
        role: "PRESTADOR",
        referral_code: code.trim().toUpperCase(),
        city_id: cityId || undefined,
      });
      router.replace("/(prestador)");
    } catch (e) {
      setInvalid(true);
      Alert.alert("Código inválido", e instanceof Error ? e.message : "Tente novamente");
    } finally {
      setBusy(false);
    }
  };

  if (invalid && !busy) {
    /** B2 — Inválido / WhatsApp */
    return (
      <Screen>
        <Title>Código inválido</Title>
        <Subtitle>
          Sem código de indicação você não consegue se cadastrar como prestador. Peça a um prestador
          ou gerente Resolveaí, ou fale conosco.
        </Subtitle>
        <Field
          autoCapitalize="characters"
          placeholder="Código"
          value={code}
          onChangeText={setCode}
        />
        <PrimaryButton label="Tentar de novo" onPress={() => setInvalid(false)} />
        <PrimaryButton
          label="Falar no WhatsApp"
          variant="forest"
          onPress={() =>
            Linking.openURL(
              "https://wa.me/?text=" +
                encodeURIComponent("Olá! Preciso de um código de indicação Resolveaí.")
            )
          }
        />
        <PrimaryButton label="Voltar" variant="outline" onPress={() => router.back()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Title>Código de indicação</Title>
      <Subtitle>Prestadores entram só com indicação de um prestador ou gerente.</Subtitle>
      <Field
        autoCapitalize="characters"
        placeholder="Código (ex: AB12CD34)"
        value={code}
        onChangeText={setCode}
      />
      <Field
        autoCapitalize="none"
        keyboardType="email-address"
        placeholder="E-mail"
        value={email}
        onChangeText={setEmail}
      />
      <Field secureTextEntry placeholder="Senha" value={password} onChangeText={setPassword} />
      <View>
        <PrimaryButton label={busy ? "Cadastrando…" : "Continuar"} onPress={onSubmit} disabled={busy} />
        <PrimaryButton label="Já tenho conta" variant="outline" onPress={() => router.push("/login")} />
      </View>
    </Screen>
  );
}
