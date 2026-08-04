import { useState } from "react";
import { Alert, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useAuth } from "@/lib/auth";
import { Field, PrimaryButton, Screen, Subtitle, Title } from "@/components/ui";

export default function LoginScreen() {
  const { login } = useAuth();
  const params = useLocalSearchParams<{ role?: string }>();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async () => {
    setBusy(true);
    try {
      const user = await login(email, password);
      if (user.role === "PRESTADOR" || user.role === "GERENTE") router.replace("/(prestador)");
      else if (user.role === "CONTRATANTE") router.replace("/(contratante)");
      else router.replace("/");
    } catch (e) {
      Alert.alert("Erro", e instanceof Error ? e.message : "Falha no login");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Title>Entrar</Title>
      <Subtitle>
        {params.role === "contratante"
          ? "Acesse para pedir orçamentos."
          : "Use o e-mail e senha da sua conta Resolveaí."}
      </Subtitle>
      <Field
        autoCapitalize="none"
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
      />
      <PrimaryButton label={busy ? "Entrando…" : "Entrar"} onPress={onSubmit} disabled={busy} />
      <View style={{ marginTop: 12 }}>
        <PrimaryButton
          label="Criar conta de contratante"
          variant="outline"
          onPress={() => router.push("/cadastro")}
        />
      </View>
    </Screen>
  );
}
