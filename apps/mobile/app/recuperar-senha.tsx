import { useState } from "react";
import { router } from "expo-router";
import { forgotPassword } from "@/lib/api";
import { AlertPopup, Field, PrimaryButton, Screen, Subtitle, Title } from "@/components/ui";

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
      <Title>Recuperar senha</Title>
      <Subtitle>
        Enviaremos um link por e-mail. Se o envio estiver desligado no servidor, peça ao admin para
        resetar em Usuários.
      </Subtitle>
      <Field
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        placeholder="E-mail"
        value={email}
        onChangeText={setEmail}
        onSubmitEditing={onSubmit}
      />
      <PrimaryButton
        label={busy ? "Enviando…" : "Enviar link"}
        onPress={onSubmit}
        disabled={busy}
      />
      <PrimaryButton label="Voltar ao login" variant="outline" onPress={() => router.back()} />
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
