import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { submitVerification, updatePayout } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import {
  AlertPopup,
  BackHeader,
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

function pixPlaceholder(t: "CPF" | "PHONE" | "EMAIL" | "RANDOM") {
  if (t === "CPF") return "000.000.000-00";
  if (t === "PHONE") return "(45) 9 0000-0000";
  if (t === "EMAIL") return "voce@email.com";
  return "chave aleatória";
}

function looksLikePix(type: "CPF" | "PHONE" | "EMAIL" | "RANDOM", key: string) {
  const k = key.trim();
  if (type === "EMAIL") return k.includes("@") && k.length >= 5;
  if (type === "PHONE") return k.replace(/\D/g, "").length >= 10;
  if (type === "CPF") return k.replace(/\D/g, "").length === 11;
  return k.length >= 8;
}

function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

/** B9 — Chave PIX · 4 de 4 · envia KYC à API */
export default function OnboardingPix() {
  const { user, refresh } = useAuth();
  const [pixType, setPixType] = useState<"CPF" | "PHONE" | "EMAIL" | "RANDOM">("CPF");
  const [pixKey, setPixKey] = useState("");
  const [holder, setHolder] = useState("");
  const [cpf, setCpf] = useState("");
  const [docsReady, setDocsReady] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [alert, setAlert] = useState<{ title: string; message: string } | null>(null);

  useEffect(() => {
    getOnboarding().then((s) => {
      if (!s) {
        setDocsReady(false);
        if (user?.full_name) setHolder(user.full_name);
        return;
      }
      if (s.pixType) setPixType(s.pixType);
      if (s.pixKey) setPixKey(s.pixKey);
      setHolder(s.fullName || user?.full_name || "");
      setCpf(s.cpf || "");
      setDocsReady(Boolean(s.docFront && s.docBack && s.selfie));
    });
  }, [user?.full_name]);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const draft = (await getOnboarding()) || { step: "docs" as const };
      const fullName = (holder.trim() || draft.fullName || user?.full_name || "").trim();
      const cpfValue = digitsOnly(cpf || draft.cpf || "");
      if (!fullName || cpfValue.length !== 11) {
        setError("Informe nome completo e um CPF válido (11 dígitos) para concluir o cadastro.");
        setBusy(false);
        return;
      }
      if (!(draft.docFront && draft.docBack && draft.selfie)) {
        setError("Volte e confirme frente, verso e selfie do documento.");
        setDocsReady(false);
        setBusy(false);
        return;
      }
      if (!pixKey.trim() || !looksLikePix(pixType, pixKey)) {
        setError("Informe uma chave PIX válida para este tipo.");
        setBusy(false);
        return;
      }

      await saveOnboarding({
        fullName,
        cpf: cpfValue,
      });

      await updatePayout({
        payout_pix_key: pixKey.trim(),
        payout_pix_key_type: pixType.toLowerCase(),
        payout_account_holder: fullName,
      });

      const status = user?.verification_status;
      if (status !== "PENDING") {
        await submitVerification({
          full_name: fullName,
          cpf: cpfValue,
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
        cpf: cpfValue,
        submittedAt: new Date().toISOString(),
      });
      await refresh();
      router.replace("/onboarding/analise");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Não foi possível enviar a verificação.";
      if (/já aprovada/i.test(msg)) {
        try {
          await updatePayout({
            payout_pix_key: pixKey.trim(),
            payout_pix_key_type: pixType.toLowerCase(),
            payout_account_holder: holder.trim() || undefined,
          });
        } catch {
          /* ignore */
        }
        await saveOnboarding({ step: "done", pixType, pixKey: pixKey.trim() });
        await refresh();
        router.replace("/(prestador)");
        return;
      }
      setError(msg);
      setAlert({ title: "Não foi possível salvar", message: msg });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll>
      <BackHeader />
      <ProgressSteps step={4} total={4} />
      <Text style={{ fontFamily: fonts.bodySemi, fontSize: 11, color: colors.muted, letterSpacing: 1.2 }}>
        CADASTRO · 4 DE 4
      </Text>
      <Title>Onde você recebe</Title>
      <Subtitle>
        Cadastre a chave PIX da sua conta. Sem ela, o saldo fica na carteira mas o saque não abre.
      </Subtitle>

      {!docsReady ? (
        <Pressable
          onPress={() => router.push("/onboarding/documentos")}
          style={{
            backgroundColor: colors.errorBg,
            borderWidth: 1,
            borderColor: colors.error,
            borderRadius: 12,
            padding: 14,
            marginBottom: spacing.md,
          }}
        >
          <Text style={{ fontFamily: fonts.bodySemi, color: colors.error, marginBottom: 4 }}>
            Documentos incompletos
          </Text>
          <Text style={{ fontFamily: fonts.body, fontSize: 13, color: colors.mutedDark, lineHeight: 18 }}>
            Toque para voltar e enviar frente, verso e selfie do documento.
          </Text>
        </Pressable>
      ) : null}

      <Label>Tipo de chave</Label>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: spacing.md }}>
        {(["CPF", "PHONE", "EMAIL", "RANDOM"] as const).map((t) => (
          <Chip
            key={t}
            label={
              t === "PHONE" ? "Celular" : t === "EMAIL" ? "E-mail" : t === "RANDOM" ? "Aleatória" : "CPF"
            }
            active={pixType === t}
            onPress={() => setPixType(t)}
          />
        ))}
      </View>

      <Label>Chave PIX</Label>
      <Field
        value={pixKey}
        onChangeText={setPixKey}
        placeholder={pixPlaceholder(pixType)}
        autoCapitalize="none"
        keyboardType={
          pixType === "PHONE" || pixType === "CPF" ? "phone-pad" : pixType === "EMAIL" ? "email-address" : "default"
        }
        style={{
          borderWidth: 2,
          borderColor: colors.ink,
          borderRadius: 14,
          fontSize: 17,
        }}
      />
      <Text style={{ fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginBottom: spacing.md }}>
        Use a mesma chave da conta bancária em seu nome.
      </Text>

      <Label>Nome do titular</Label>
      <Field value={holder} onChangeText={setHolder} placeholder="Como no documento" />

      <Label>CPF</Label>
      <Field
        value={cpf}
        onChangeText={setCpf}
        placeholder="000.000.000-00"
        keyboardType="number-pad"
        style={{ marginBottom: spacing.sm }}
      />
      <Text style={{ fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginBottom: spacing.md }}>
        Usado na verificação do cadastro. Pode ser o mesmo da chave PIX se for CPF.
      </Text>

      {error ? (
        <Text style={{ fontFamily: fonts.body, color: colors.error, marginBottom: spacing.sm, fontSize: 14 }}>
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

      <PrimaryButton
        label={busy ? "Salvando PIX e enviando…" : "Salvar PIX e enviar cadastro"}
        onPress={submit}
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
