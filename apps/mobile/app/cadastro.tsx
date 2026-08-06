import { useEffect, useState } from "react";
import { Linking, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/lib/auth";
import { listCities, type City } from "@/lib/api";
import { AlertPopup, Field, PrimaryButton, Screen } from "@/components/ui";
import { colors, fonts, spacing } from "@/lib/theme";

/** A16 — Completar cadastro (contratante; hi-fi sem SMS) */
export default function CadastroScreen() {
  const { register } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accepted, setAccepted] = useState(true);
  const [cities, setCities] = useState<City[]>([]);
  const [cityId, setCityId] = useState("");
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState<{ title: string; message: string } | null>(null);

  useEffect(() => {
    listCities()
      .then((c) => {
        setCities(c);
        if (c[0]) setCityId(c[0].id);
      })
      .catch(() => {});
  }, []);

  const onSubmit = async () => {
    if (fullName.trim().length < 2) {
      setAlert({ title: "Nome", message: "Informe como te chamamos." });
      return;
    }
    if (!email.trim() || password.length < 6) {
      setAlert({
        title: "Dados incompletos",
        message: "Informe e-mail e senha com pelo menos 6 caracteres.",
      });
      return;
    }
    if (!accepted) {
      setAlert({ title: "Termos", message: "Aceite os Termos de uso para continuar." });
      return;
    }
    setBusy(true);
    try {
      await register({
        email: email.trim(),
        password,
        full_name: fullName.trim(),
        role: "CONTRATANTE",
        city_id: cityId || undefined,
      });
      router.replace("/(contratante)");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Falha no cadastro";
      setAlert({ title: "Erro no cadastro", message: msg });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll>
      <Pressable onPress={() => router.back()} hitSlop={12} style={{ marginBottom: 20 }}>
        <Text style={{ fontSize: 22, color: colors.ink }}>←</Text>
      </Pressable>

      <View
        style={{
          flexDirection: "row",
          gap: 10,
          alignItems: "center",
          backgroundColor: colors.forestBg,
          borderWidth: 1,
          borderColor: colors.forest,
          borderRadius: 13,
          paddingVertical: 13,
          paddingHorizontal: 16,
          marginBottom: 28,
        }}
      >
        <Text style={{ fontSize: 15, color: colors.forest }}>✓</Text>
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: colors.forest }}>
          Pronto para criar sua conta
        </Text>
      </View>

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
        Como te chamamos?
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
        O prestador vê só o seu nome e o bairro do serviço.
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
        Nome completo
      </Text>
      <Field
        placeholder="Mariana Costa"
        value={fullName}
        onChangeText={setFullName}
        autoCapitalize="words"
        style={{
          borderWidth: 2,
          borderColor: colors.ink,
          borderRadius: 14,
          fontSize: 17,
          marginBottom: spacing.md,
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
        }}
      >
        E-mail <Text style={{ textTransform: "none", letterSpacing: 0, fontWeight: "500" }}>(para recibos)</Text>
      </Text>
      <Field
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        placeholder="seu@email.com"
        value={email}
        onChangeText={setEmail}
        style={{ borderRadius: 14, marginBottom: spacing.md }}
      />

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
        Senha
      </Text>
      <Field
        secureTextEntry
        placeholder="Mínimo 6 caracteres"
        value={password}
        onChangeText={setPassword}
        style={{ borderRadius: 14, marginBottom: spacing.md }}
      />

      {cities.length > 1 ? (
        <View style={{ marginBottom: spacing.md }}>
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
            Cidade
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {cities.map((c) => (
              <Pressable
                key={c.id}
                onPress={() => setCityId(c.id)}
                style={{
                  backgroundColor: cityId === c.id ? colors.ink : colors.white,
                  borderWidth: 1,
                  borderColor: cityId === c.id ? colors.ink : colors.border,
                  borderRadius: 9,
                  paddingVertical: 9,
                  paddingHorizontal: 13,
                }}
              >
                <Text
                  style={{
                    fontFamily: fonts.bodySemi,
                    fontSize: 13,
                    color: cityId === c.id ? colors.cream : colors.ink,
                  }}
                >
                  {c.name}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      <Pressable
        onPress={() => setAccepted((v) => !v)}
        style={{
          flexDirection: "row",
          gap: 12,
          alignItems: "flex-start",
          backgroundColor: colors.white,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: 14,
          padding: 16,
          marginBottom: spacing.lg,
        }}
      >
        <View
          style={{
            width: 22,
            height: 22,
            borderRadius: 6,
            backgroundColor: accepted ? colors.ink : colors.white,
            borderWidth: accepted ? 0 : 1.5,
            borderColor: colors.borderStrong,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {accepted ? <Text style={{ color: colors.white, fontSize: 13 }}>✓</Text> : null}
        </View>
        <Text style={{ flex: 1, fontFamily: fonts.body, fontSize: 13, lineHeight: 20, color: colors.mutedDark }}>
          Aceito os{" "}
          <Text
            style={{ color: colors.brandDark, fontFamily: fonts.bodySemi }}
            onPress={() => Linking.openURL("https://resolveai.app/termos")}
          >
            Termos de uso
          </Text>{" "}
          e autorizo o contato de prestadores sobre os meus pedidos.
        </Text>
      </Pressable>

      <PrimaryButton
        label={busy ? "Criando…" : "Criar conta"}
        onPress={onSubmit}
        disabled={busy}
      />

      <Pressable
        onPress={() => router.push("/login")}
        style={{ alignItems: "center", paddingVertical: 16 }}
      >
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: colors.mutedDark }}>
          Já tenho conta
        </Text>
      </Pressable>

      <AlertPopup
        visible={!!alert}
        title={alert?.title ?? ""}
        message={alert?.message ?? ""}
        onClose={() => setAlert(null)}
      />
    </Screen>
  );
}
