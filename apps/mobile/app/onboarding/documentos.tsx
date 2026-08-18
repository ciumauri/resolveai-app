import { useEffect, useState } from "react";
import { Alert, Image, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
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
import { uploadVerificationDoc } from "@/lib/api";
import { getOnboarding, saveOnboarding, type OnboardingState } from "@/lib/onboarding";
import { colors, fonts, spacing } from "@/lib/theme";

/** B7 — Documentos · 2 de 4 */
export default function OnboardingDocumentos() {
  const [fullName, setFullName] = useState("");
  const [cpf, setCpf] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [docFront, setDocFront] = useState<string | null>(null);
  const [docBack, setDocBack] = useState<string | null>(null);
  const [selfie, setSelfie] = useState<string | null>(null);
  const [busyKind, setBusyKind] = useState<string | null>(null);

  useEffect(() => {
    getOnboarding().then((s) => {
      if (!s) return;
      setFullName(s.fullName || "");
      setCpf(s.cpf || "");
      setBirthDate(s.birthDate || "");
      if (s.docFrontUri) setDocFront(s.docFrontUri);
      if (s.docBackUri) setDocBack(s.docBackUri);
      if (s.selfieUri) setSelfie(s.selfieUri);
    });
  }, []);

  const pick = async (kind: "FRONT" | "BACK" | "SELFIE") => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Permissão necessária", "Libere o acesso às fotos para enviar o documento.");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.7,
      selectionLimit: 1,
    });
    if (res.canceled || !res.assets[0]?.uri) return;
    const uri = res.assets[0].uri;
    setBusyKind(kind);
    try {
      await uploadVerificationDoc(kind, uri);
      const patch: Partial<OnboardingState> = {};
      if (kind === "FRONT") {
        setDocFront(uri);
        patch.docFront = true;
        patch.docFrontUri = uri;
      }
      if (kind === "BACK") {
        setDocBack(uri);
        patch.docBack = true;
        patch.docBackUri = uri;
      }
      if (kind === "SELFIE") {
        setSelfie(uri);
        patch.selfie = true;
        patch.selfieUri = uri;
      }
      await saveOnboarding(patch);
    } catch (e) {
      Alert.alert("Upload", e instanceof Error ? e.message : "Não foi possível enviar.");
    } finally {
      setBusyKind(null);
    }
  };

  const continueNext = async () => {
    if (!fullName.trim() || cpf.replace(/\D/g, "").length !== 11) {
      Alert.alert("Dados incompletos", "Informe nome completo e um CPF válido.");
      return;
    }
    if (!docFront || !docBack || !selfie) {
      Alert.alert("Documentos", "Envie frente, verso e a selfie com o documento.");
      return;
    }
    await saveOnboarding({
      step: "categories",
      fullName: fullName.trim(),
      cpf: cpf.trim(),
      birthDate: birthDate.trim(),
      docFront: true,
      docBack: true,
      selfie: true,
      docFrontUri: docFront,
      docBackUri: docBack,
      selfieUri: selfie,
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
        <DocSlot
          label={busyKind === "FRONT" ? "Enviando…" : docFront ? "Frente enviada" : "Frente"}
          uri={docFront}
          done={!!docFront}
          onPress={() => pick("FRONT")}
        />
        <DocSlot
          label={busyKind === "BACK" ? "Enviando…" : docBack ? "Verso enviado" : "Verso"}
          uri={docBack}
          done={!!docBack}
          onPress={() => pick("BACK")}
        />
      </View>

      <Label>Selfie segurando o documento</Label>
      <Pressable
        onPress={() => pick("SELFIE")}
        style={{
          height: 104,
          borderRadius: 14,
          borderWidth: 1.5,
          borderStyle: selfie ? "solid" : "dashed",
          borderColor: selfie ? colors.forest : "#7A8C7C",
          backgroundColor: selfie ? colors.forestBg : "transparent",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: spacing.md,
          overflow: "hidden",
        }}
      >
        {selfie ? (
          <Image source={{ uri: selfie }} style={{ width: "100%", height: "100%" }} />
        ) : (
          <Text style={{ fontFamily: fonts.bodySemi, color: colors.muted }}>
            {busyKind === "SELFIE" ? "Enviando…" : "Tirar selfie agora"}
          </Text>
        )}
      </Pressable>

      <Card>
        <Text style={{ fontFamily: fonts.body, fontSize: 13, color: colors.mutedDark, lineHeight: 20 }}>
          O cliente vê apenas seu nome, foto e o selo de verificado.
        </Text>
      </Card>

      <PrimaryButton label="Continuar" onPress={continueNext} disabled={!!busyKind} />
    </Screen>
  );
}

function DocSlot({
  label,
  done,
  uri,
  onPress,
}: {
  label: string;
  done: boolean;
  uri: string | null;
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
        borderColor: done ? colors.forest : "#7A8C7C",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        overflow: "hidden",
      }}
    >
      {uri ? (
        <Image source={{ uri }} style={{ width: "100%", height: "100%" }} />
      ) : (
        <>
          <Text style={{ fontSize: 18, color: colors.muted }}>+</Text>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: colors.muted }}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}
