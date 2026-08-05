import { useState } from "react";
import { router } from "expo-router";
import { changePassword } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { AlertPopup, Field, PrimaryButton, Screen, Subtitle, Title } from "@/components/ui";

/** Obrigatório após reset admin (senha temporária 123456). */
export default function NovaSenhaScreen() {
  const { user, refresh, logout } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("123456");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState<{ title: string; message: string } | null>(null);

  const goHome = () => {
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role === "PRESTADOR" || user.role === "GERENTE" || user.role === "ADMIN") {
      router.replace("/(prestador)");
    } else {
      router.replace("/(contratante)");
    }
  };

  const onSubmit = async () => {
    if (password.length < 6) {
      setAlert({ title: "Senha fraca", message: "A nova senha deve ter pelo menos 6 caracteres." });
      return;
    }
    if (password === "123456") {
      setAlert({
        title: "Senha inválida",
        message: "Escolha uma senha diferente da temporária (123456).",
      });
      return;
    }
    if (password !== confirm) {
      setAlert({ title: "Confirmação", message: "As senhas não coincidem." });
      return;
    }
    setBusy(true);
    try {
      await changePassword(currentPassword, password);
      await refresh();
      setAlert({ title: "Pronto", message: "Senha atualizada. Bem-vindo de volta." });
    } catch (e) {
      setAlert({
        title: "Não foi possível salvar",
        message: e instanceof Error ? e.message : "Falha ao alterar senha.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll>
      <Title>Criar nova senha</Title>
      <Subtitle>Sua senha foi resetada. Defina uma nova para continuar usando o app.</Subtitle>
      <Field
        secureTextEntry
        placeholder="Senha temporária (123456)"
        value={currentPassword}
        onChangeText={setCurrentPassword}
      />
      <Field
        secureTextEntry
        placeholder="Nova senha"
        value={password}
        onChangeText={setPassword}
      />
      <Field
        secureTextEntry
        placeholder="Confirmar nova senha"
        value={confirm}
        onChangeText={setConfirm}
        onSubmitEditing={onSubmit}
      />
      <PrimaryButton label={busy ? "Salvando…" : "Salvar nova senha"} onPress={onSubmit} disabled={busy} />
      <PrimaryButton
        label="Sair"
        variant="outline"
        onPress={async () => {
          await logout();
          router.replace("/login");
        }}
      />
      <AlertPopup
        visible={!!alert}
        title={alert?.title ?? ""}
        message={alert?.message ?? ""}
        onClose={() => {
          const ok = alert?.title === "Pronto";
          setAlert(null);
          if (ok) goHome();
        }}
      />
    </Screen>
  );
}
