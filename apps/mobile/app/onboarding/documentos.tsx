import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import {
  Card,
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

/** B7 — Documentos · 2 de 4 */
export default function OnboardingDocumentos() {
  const [fullName, setFullName] = useState("");
  const [cpf, setCpf] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [docFront, setDocFront] = useState(false);
  const [docBack, setDocBack] = useState(false);
  const [selfie, setSelfie] = useState(false);

  useEffect(() => {
    getOnboarding().then((s) => {
      if (!s) return;
      setFullName(s.fullName || "");
      setCpf(s.cpf || "");
      setBirthDate(s.birthDate || "");
      setDocFront(!!s.docFront);
      setDocBack(!!s.docBack);
      setSelfie(!!s.selfie);
    });
  }, []);

  const continueNext = async () => {
    await saveOnboarding({
      step: "categories",
      fullName: fullName.trim(),
      cpf: cpf.trim(),
      birthDate: birthDate.trim(),
      docFront,
      docBack,
      selfie,
    });
    router.push("/onboarding/categorias");
  };

  return (
    <Screen scroll>
      <ProgressSteps step={2} total={4} />
      <Text style={{ fontFamily: fonts.bodySemi, fontSize: 11, color: colors.muted, letterSpacing: 1.2 }}>
        CADASTRO · 2 DE 4
      </Text>
      <Title>Quem é você</Title>
      <Subtitle>Só o time da Resolveaí vê seus documentos.</Subtitle>

      <Label>Nome completo</Label>
      <Field value={fullName} onChangeText={setFullName} placeholder="Nome completo" />
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Label>CPF</Label>
          <Field value={cpf} onChangeText={setCpf} placeholder="000.000.000-00" keyboardType="number-pad" />
        </View>
        <View style={{ width: 120 }}>
          <Label>Nascimento</Label>
          <Field value={birthDate} onChangeText={setBirthDate} placeholder="DD/MM/AAAA" />
        </View>
      </View>

      <Label>Documento com foto</Label>
      <View style={{ flexDirection: "row", gap: 10, marginBottom: spacing.md }}>
        <DocSlot label={docFront ? "Frente enviada" : "Frente"} done={docFront} onPress={() => setDocFront(true)} />
        <DocSlot label={docBack ? "Verso enviado" : "Verso"} done={docBack} onPress={() => setDocBack(true)} />
      </View>

      <Label>Selfie segurando o documento</Label>
      <Pressable
        onPress={() => setSelfie(true)}
        style={{
          height: 104,
          borderRadius: 14,
          borderWidth: 1.5,
          borderStyle: "dashed",
          borderColor: selfie ? colors.forest : "#A79E92",
          backgroundColor: selfie ? colors.forestBg : "transparent",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: spacing.md,
        }}
      >
        <Text style={{ fontFamily: fonts.bodySemi, color: selfie ? colors.forest : colors.muted }}>
          {selfie ? "Selfie enviada" : "Tirar selfie agora"}
        </Text>
      </Pressable>

      <Card>
        <Text style={{ fontFamily: fonts.body, fontSize: 13, color: colors.mutedDark, lineHeight: 20 }}>
          O cliente vê apenas seu nome, foto e o selo de verificado.
        </Text>
      </Card>

      <PrimaryButton label="Continuar" onPress={continueNext} />
    </Screen>
  );
}

function DocSlot({
  label,
  done,
  onPress,
}: {
  label: string;
  done: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        flex: 1,
        height: 104,
        borderRadius: 14,
        backgroundColor: done ? colors.white : "transparent",
        borderWidth: done ? 1 : 1.5,
        borderStyle: done ? "solid" : "dashed",
        borderColor: done ? colors.forest : "#A79E92",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
      }}
    >
      <Text style={{ fontSize: 18, color: done ? colors.forest : colors.muted }}>
        {done ? "✓" : "+"}
      </Text>
      <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: done ? colors.forest : colors.muted }}>
        {label}
      </Text>
    </Pressable>
  );
}
