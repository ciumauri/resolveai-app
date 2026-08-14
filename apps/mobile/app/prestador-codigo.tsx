import { useEffect, useState } from "react";
import { Linking, Pressable, Text } from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/lib/auth";
import { listCities, type City } from "@/lib/api";
import {
  AlertPopup,
  Field,
  Label,
  PasswordField,
  PrimaryButton,
  ProgressSteps,
  Screen,
  Subtitle,
  Title,
} from "@/components/ui";
import { colors, fonts } from "@/lib/theme";

/** Formato real do backend: 8 chars A–Z / 0–9, sem hífen/ponto. */
const CODE_LEN = 8;

function normalizeReferralCode(raw: string) {
  return raw.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, CODE_LEN);
}

/** B1 / B2 — Código de indicação (formulário fixo; erros só em modal). */
export default function PrestadorCodigoScreen() {
  const { register, user } = useAuth();
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [cityId, setCityId] = useState("");
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState<{ title: string; message: string } | null>(null);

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
      setAlert({
        title: "Código incompleto",
        message: `Digite o código de ${CODE_LEN} caracteres (letras e números), como ABCDEFGH.`,
      });
      return;
    }
    if (!email.trim() || password.length < 6) {
      setAlert({
        title: "Dados incompletos",
        message: "Informe e-mail e uma senha com no mínimo 6 caracteres.",
      });
      return;
    }
    setBusy(true);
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
      setAlert({
        title: "Código inválido",
        message:
          e instanceof Error
            ? e.message
            : "Código não encontrado ou desativado. Peça um código válido a um prestador ou gerente Resolveaí.",
      });
    } finally {
      setBusy(false);
    }
  };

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
        placeholder="ABCDEFGH"
        value={code}
        onChangeText={(t) => setCode(normalizeReferralCode(t))}
      />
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
      <Pressable
        onPress={() =>
          Linking.openURL(
            "https://wa.me/?text=" +
              encodeURIComponent("Olá! Preciso de um código de indicação Resolveaí.")
          )
        }
        style={{ marginTop: 8, paddingVertical: 8 }}
      >
        <Text style={{ fontFamily: fonts.body, fontSize: 14, color: colors.muted, textAlign: "center" }}>
          Não tem código? Falar no WhatsApp
        </Text>
      </Pressable>

      <AlertPopup
        visible={!!alert}
        title={alert?.title || ""}
        message={alert?.message || ""}
        confirmLabel="Entendi"
        onClose={() => setAlert(null)}
      />
    </Screen>
  );
}
