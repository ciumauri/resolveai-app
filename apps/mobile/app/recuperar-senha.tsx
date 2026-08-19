import { useState } from "react";
import { Pressable, Text } from "react-native";
import { router } from "expo-router";
import { forgotPassword } from "@/lib/api";
import { AlertPopup, Field, PrimaryButton, Screen } from "@/components/ui";
import { colors, fonts, spacing } from "@/lib/theme";

/** Recuperação por e-mail (substitui A15 SMS no produto) */
export default function RecuperarSenhaScreen() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState<{ title: string; message: string } | null>(null);

  const onSubmit = async () => {
    if (!email.trim()) {
      setAlert({ title: "E-mail obrigatório", message: "Informe o e-mail da sua conta." });
      return;
    }
    setBusy(true);
    try {
      const res = await forgotPassword(email.trim());
      setAlert({
        title: "Verifique seu e-mail",
        message: res.message || "Se existir conta, enviamos o link de redefinição.",
      });
    } catch (e) {
      setAlert({
        title: "Não foi possível recuperar",
        message:
          e instanceof Error
            ? e.message
            : "Recuperação indisponível. Peça ao admin para resetar sua senha.",
      });
    } finally {
      setBusy(false);
    }
  };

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
        Recuperar senha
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
        Informe o e-mail da sua conta. Mandamos um link para você criar uma nova senha.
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
        onSubmitEditing={onSubmit}
        style={{
          borderWidth: 2,
          borderColor: colors.ink,
          borderRadius: 14,
          fontSize: 17,
          marginBottom: spacing.lg,
        }}
      />

      <PrimaryButton
        label={busy ? "Enviando…" : "Enviar link"}
        onPress={onSubmit}
        disabled={busy}
      />

      <AlertPopup
        visible={!!alert}
        title={alert?.title ?? ""}
        message={alert?.message ?? ""}
        onClose={() => {
          setAlert(null);
          if (alert?.title === "Verifique seu e-mail") router.replace("/login");
        }}
      />
    </Screen>
  );
}
