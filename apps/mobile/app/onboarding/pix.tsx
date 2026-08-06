import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { router } from "expo-router";
import { submitVerification, updatePayout } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import {
  Card,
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

/** B9 — Chave PIX · 4 de 4 · envia KYC à API */
export default function OnboardingPix() {
  const { user, refresh } = useAuth();
  const [pixType, setPixType] = useState<"CPF" | "PHONE" | "EMAIL">("CPF");
  const [pixKey, setPixKey] = useState("");
  const [holder, setHolder] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getOnboarding().then((s) => {
      if (!s) return;
      if (s.pixType) setPixType(s.pixType);
      if (s.pixKey) setPixKey(s.pixKey);
      if (s.fullName) setHolder(s.fullName);
    });
  }, []);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const draft = (await getOnboarding()) || { step: "docs" as const };
      const fullName = (holder.trim() || draft.fullName || "").trim();
      const cpf = (draft.cpf || "").trim();
      if (!fullName || !cpf) {
        setError("Volte e preencha nome e CPF nos documentos.");
        setBusy(false);
        return;
      }
      if (!(draft.docFront && draft.docBack && draft.selfie)) {
        setError("Volte e confirme frente, verso e selfie do documento.");
        setBusy(false);
        return;
      }

      if (pixKey.trim()) {
        try {
          await updatePayout({
            payout_pix_key: pixKey.trim(),
            payout_pix_key_type: pixType,
            payout_account_holder: fullName || undefined,
          });
        } catch {
          /* PIX opcional se falhar — KYC ainda segue */
        }
      }

      const status = user?.verification_status;
      // Já na fila: só avança para a tela de análise
      if (status !== "PENDING") {
        await submitVerification({
          full_name: fullName,
          cpf,
          birth_date: draft.birthDate || undefined,
          doc_front: true,
          doc_back: true,
          selfie: true,
        });
      }

      await saveOnboarding({
        step: "review",
        pixType,
        pixKey: pixKey.trim(),
        fullName,
        submittedAt: new Date().toISOString(),
      });
      await refresh();
      router.replace("/onboarding/analise");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Não foi possível enviar a verificação.";
      // Conta já aprovada de verdade: libera o fluxo em vez de travar no B9
      if (/já aprovada/i.test(msg)) {
        await saveOnboarding({ step: "done", pixType, pixKey: pixKey.trim() });
        await refresh();
        router.replace("/(prestador)");
        return;
      }
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll>
      <ProgressSteps step={4} total={4} />
      <Text style={{ fontFamily: fonts.bodySemi, fontSize: 11, color: colors.muted, letterSpacing: 1.2 }}>
        CADASTRO · 4 DE 4
      </Text>
      <Title>Onde você recebe</Title>
      <Subtitle>Saque por PIX depois que o cliente confirmar o serviço.</Subtitle>

      <Label>Tipo de chave</Label>
      <View style={{ flexDirection: "row", gap: 8, marginBottom: spacing.md }}>
        {(["CPF", "PHONE", "EMAIL"] as const).map((t) => (
          <View key={t} style={{ flex: 1 }}>
            <Chip
              label={t === "PHONE" ? "Celular" : t === "EMAIL" ? "E-mail" : "CPF"}
              active={pixType === t}
              onPress={() => setPixType(t)}
            />
          </View>
        ))}
      </View>

      <Label>Chave</Label>
      <Field value={pixKey} onChangeText={setPixKey} placeholder="Sua chave PIX" autoCapitalize="none" />

      <Label>Titular</Label>
      <Field value={holder} onChangeText={setHolder} placeholder="Nome do titular" />

      {error ? (
        <Text style={{ fontFamily: fonts.body, color: "#9B2C2C", marginBottom: spacing.sm, fontSize: 14 }}>
          {error}
        </Text>
      ) : null}

      <Card ink style={{ marginTop: spacing.md }}>
        <Text
          style={{
            fontFamily: fonts.bodySemi,
            fontSize: 11,
            letterSpacing: 1.2,
            textTransform: "uppercase",
            color: colors.brand,
            marginBottom: 14,
          }}
        >
          Como o dinheiro chega até você
        </Text>
        {[
          "Cliente paga na Resolveaí",
          "Você conclui e o cliente confirma",
          "80% cai na sua carteira",
          "Você saca por PIX quando quiser",
        ].map((line, i) => (
          <View key={line} style={{ flexDirection: "row", gap: 12, marginBottom: 10, alignItems: "center" }}>
            <Text style={{ fontFamily: fonts.display, fontSize: 15, color: colors.brand }}>{i + 1}</Text>
            <Text style={{ fontFamily: fonts.body, fontSize: 14, color: colors.cream + "CC", flex: 1 }}>
              {line}
            </Text>
          </View>
        ))}
      </Card>

      <PrimaryButton label={busy ? "Enviando…" : "Enviar cadastro"} onPress={submit} disabled={busy} />
    </Screen>
  );
}
