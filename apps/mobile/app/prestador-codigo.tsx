import { useEffect, useState } from "react";
import { Alert, Linking, Text, View } from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/lib/auth";
import { listCities, type City } from "@/lib/api";
import {
  Card,
  Field,
  Label,
  PasswordField,
  PrimaryButton,
  ProgressSteps,
  Screen,
  StatusPill,
  Subtitle,
  Title,
} from "@/components/ui";
import { colors, fonts, spacing } from "@/lib/theme";

/** Formato real do backend: 8 chars A–Z / 0–9 (ex.: EEL78XDL), sem hífen/ponto. */
const CODE_LEN = 8;

function normalizeReferralCode(raw: string) {
  return raw.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, CODE_LEN);
}

/** B1 / B2 — Código de indicação */
export default function PrestadorCodigoScreen() {
  const { register, user } = useAuth();
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [cityId, setCityId] = useState("");
  const [busy, setBusy] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [validHint, setValidHint] = useState(false);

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
    const normalized = normalizeReferralCode(code);
    if (normalized.length !== CODE_LEN) {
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
        referral_code: normalized,
        city_id: cityId || undefined,
      });
      router.replace("/onboarding/documentos");
    } catch (e) {
      setInvalid(true);
      Alert.alert("Código inválido", e instanceof Error ? e.message : "Tente novamente");
    } finally {
      setBusy(false);
    }
  };

  if (invalid && !busy) {
    return (
      <Screen scroll>
        <ProgressSteps step={1} total={4} />
        <Title>Código inválido</Title>
        <Card style={{ borderColor: colors.error, borderWidth: 2 }}>
          <StatusPill label="Erro" tone="warn" />
          <Text style={{ fontFamily: fonts.body, color: colors.error, marginTop: spacing.sm }}>
            Código não encontrado ou desativado. Use o código de 8 caracteres (letras e números),
            como EEL78XDL.
          </Text>
        </Card>
        <Card>
          <Text style={{ fontFamily: fonts.display, fontSize: 16 }}>Não tem código?</Text>
          <Text style={{ fontFamily: fonts.body, color: colors.muted, marginTop: 6 }}>
            Peça a um prestador/gerente Resolveaí ou fale no WhatsApp.
          </Text>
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
        </Card>
        <Field
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={CODE_LEN}
          placeholder="EEL78XDL"
          value={code}
          onChangeText={(t) => setCode(normalizeReferralCode(t))}
        />
        <PrimaryButton label="Tentar de novo" onPress={() => setInvalid(false)} />
        <PrimaryButton label="Voltar" variant="outline" onPress={() => router.back()} />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <ProgressSteps step={1} total={4} />
      <Title>Qual é o seu código?</Title>
      <Subtitle>
        Prestadores entram só com indicação. O indicador recebe 10% — não sai do seu bolso.
      </Subtitle>
      <Label>Código de indicação</Label>
      <Field
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={CODE_LEN}
        placeholder="EEL78XDL"
        value={code}
        onChangeText={(t) => {
          const next = normalizeReferralCode(t);
          setCode(next);
          setValidHint(next.length === CODE_LEN);
        }}
      />
      {validHint ? <StatusPill label="Formato ok — vamos validar no cadastro" tone="ok" /> : null}
      <Label>E-mail</Label>
      <Field
        autoCapitalize="none"
        keyboardType="email-address"
        placeholder="voce@email.com"
        value={email}
        onChangeText={setEmail}
      />
      <Label>Senha</Label>
      <PasswordField placeholder="Mín. 6 caracteres" value={password} onChangeText={setPassword} />
      <PrimaryButton label={busy ? "Cadastrando…" : "Continuar"} onPress={onSubmit} disabled={busy} />
      <PrimaryButton label="Já tenho conta" variant="outline" onPress={() => router.push("/login")} />
    </Screen>
  );
}
