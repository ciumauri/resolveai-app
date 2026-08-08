import { useState } from "react";
import { Linking, Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useAuth } from "@/lib/auth";
import { friendlyErrorMessage } from "@/lib/errors";
import { AlertPopup, Field, PrimaryButton, Screen } from "@/components/ui";
import { colors, fonts, spacing } from "@/lib/theme";

/** A14 — Entrar (e-mail/senha; hi-fi sem SMS) */
export default function LoginScreen() {
  const { login } = useAuth();
  const params = useLocalSearchParams<{ role?: string }>();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState<{ title: string; message: string } | null>(null);

  const onSubmit = async () => {
    if (!email.trim() || !password) {
      setAlert({ title: "Dados incompletos", message: "Informe e-mail e senha." });
      return;
    }
    setBusy(true);
    try {
      const user = await login(email, password);
      if (user.must_change_password) {
        router.replace("/nova-senha");
        return;
      }
      if (user.role === "PRESTADOR" || user.role === "GERENTE" || user.role === "ADMIN") {
        router.replace("/(prestador)");
      } else if (user.role === "CONTRATANTE") {
        router.replace("/(contratante)");
      } else {
        router.replace("/");
      }
    } catch (e) {
      setAlert({
        title: "Não foi possível entrar",
        message: friendlyErrorMessage(e, "Não foi possível entrar. Tente de novo."),
      });
    } finally {
      setBusy(false);
    }
  };

  const soon = (provider: string) =>
    setAlert({
      title: provider,
      message: "Em breve. Por enquanto use e-mail e senha.",
    });

  return (
    <Screen scroll>
      <Pressable onPress={() => router.back()} hitSlop={12} style={{ marginBottom: 28 }}>
        <Text style={{ fontSize: 22, color: colors.ink }}>←</Text>
      </Pressable>

      <Text
        style={{
          fontFamily: fonts.displayBlack,
          fontSize: 36,
          lineHeight: 38,
          letterSpacing: -1.2,
          color: colors.ink,
          marginBottom: 12,
        }}
      >
        Seu e-mail
      </Text>
      <Text
        style={{
          fontFamily: fonts.body,
          fontSize: 16,
          lineHeight: 24,
          color: colors.mutedDark,
          marginBottom: 28,
        }}
      >
        Uma conta só, com ou sem cadastro anterior. Entre com e-mail e senha.
      </Text>

      <Text
        style={{
          fontFamily: fonts.bodySemi,
          fontSize: 11,
          letterSpacing: 1.2,
          textTransform: "uppercase",
          color: colors.muted,
          marginBottom: 8,
        }}
      >
        E-mail
      </Text>
      <Field
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        placeholder="seu@email.com"
        value={email}
        onChangeText={setEmail}
        style={{
          borderWidth: 2,
          borderColor: colors.ink,
          borderRadius: 14,
          fontFamily: fonts.display,
          fontSize: 18,
          marginBottom: spacing.sm,
        }}
      />

      <Text
        style={{
          fontFamily: fonts.bodySemi,
          fontSize: 11,
          letterSpacing: 1.2,
          textTransform: "uppercase",
          color: colors.muted,
          marginBottom: 8,
          marginTop: 8,
        }}
      >
        Senha
      </Text>
      <Field
        secureTextEntry
        placeholder="Sua senha"
        value={password}
        onChangeText={setPassword}
        onSubmitEditing={onSubmit}
        style={{ borderRadius: 14, marginBottom: 8 }}
      />

      <Pressable onPress={() => router.push("/recuperar-senha")} style={{ marginBottom: 20 }}>
        <Text style={{ fontFamily: fonts.bodySemi, color: colors.brandDark, fontSize: 14 }}>
          Esqueci a senha
        </Text>
      </Pressable>

      <PrimaryButton label={busy ? "Entrando…" : "Entrar"} onPress={onSubmit} disabled={busy} />

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 14,
          marginVertical: 24,
        }}
      >
        <View style={{ flex: 1, height: 1, backgroundColor: colors.borderStrong }} />
        <Text
          style={{
            fontFamily: fonts.bodySemi,
            fontSize: 12,
            letterSpacing: 1.4,
            textTransform: "uppercase",
            color: colors.muted,
          }}
        >
          ou
        </Text>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.borderStrong }} />
      </View>

      <Pressable
        onPress={() => soon("Google")}
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 12,
          backgroundColor: colors.white,
          borderWidth: 1,
          borderColor: colors.ink,
          borderRadius: 14,
          paddingVertical: 16,
          marginBottom: 10,
        }}
      >
        <Text style={{ fontFamily: fonts.display, fontSize: 17 }}>G</Text>
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 16, color: colors.ink }}>
          Continuar com Google
        </Text>
      </Pressable>
      <Pressable
        onPress={() => soon("Apple")}
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 12,
          backgroundColor: colors.white,
          borderWidth: 1,
          borderColor: colors.ink,
          borderRadius: 14,
          paddingVertical: 16,
          marginBottom: 16,
        }}
      >
        <Text style={{ fontFamily: fonts.display, fontSize: 17 }}>A</Text>
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 16, color: colors.ink }}>
          Continuar com Apple
        </Text>
      </Pressable>

      {params.role !== "prestador" ? (
        <Pressable
          onPress={() => router.push("/cadastro")}
          style={{ alignItems: "center", paddingVertical: 8, marginBottom: 12 }}
        >
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink }}>
            Criar conta de contratante →
          </Text>
        </Pressable>
      ) : null}

      <Text
        style={{
          marginTop: "auto",
          fontFamily: fonts.body,
          fontSize: 12,
          lineHeight: 18,
          color: colors.muted,
          textAlign: "center",
          paddingTop: spacing.lg,
        }}
      >
        Ao continuar você aceita os{" "}
        <Text
          style={{ color: colors.brandDark, fontFamily: fonts.bodySemi }}
          onPress={() => Linking.openURL("https://resolveai.app/termos")}
        >
          Termos de uso
        </Text>{" "}
        e a{" "}
        <Text
          style={{ color: colors.brandDark, fontFamily: fonts.bodySemi }}
          onPress={() => Linking.openURL("https://resolveai.app/privacidade")}
        >
          Política de privacidade
        </Text>{" "}
        da Resolveaí.
      </Text>

      <AlertPopup
        visible={!!alert}
        title={alert?.title ?? ""}
        message={alert?.message ?? ""}
        onClose={() => setAlert(null)}
      />
    </Screen>
  );
}
