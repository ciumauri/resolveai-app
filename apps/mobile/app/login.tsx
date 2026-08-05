import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useAuth } from "@/lib/auth";
import { AlertPopup, Field, PrimaryButton, Screen, Subtitle, Title } from "@/components/ui";
import { colors, fonts } from "@/lib/theme";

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
      const msg = e instanceof Error ? e.message : "Falha no login";
      setAlert({ title: "Não foi possível entrar", message: msg });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll>
      <Title>Entrar</Title>
      <Subtitle>
        {params.role === "contratante"
          ? "Acesse para pedir orçamentos."
          : "Use o e-mail e senha da sua conta Resolveaí."}
      </Subtitle>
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
        placeholder="Senha"
        value={password}
        onChangeText={setPassword}
        onSubmitEditing={onSubmit}
      />
      <Pressable onPress={() => router.push("/recuperar-senha")} style={{ marginBottom: 12 }}>
        <Text style={{ fontFamily: fonts.bodySemi, color: colors.brand, fontSize: 14 }}>
          Esqueci a senha
        </Text>
      </Pressable>
      <PrimaryButton label={busy ? "Entrando…" : "Entrar"} onPress={onSubmit} disabled={busy} />
      <View style={{ marginTop: 12 }}>
        <PrimaryButton
          label="Criar conta de contratante"
          variant="outline"
          onPress={() => router.push("/cadastro")}
        />
      </View>
      <AlertPopup
        visible={!!alert}
        title={alert?.title ?? ""}
        message={alert?.message ?? ""}
        onClose={() => setAlert(null)}
      />
    </Screen>
  );
}
