import { Redirect, router } from "expo-router";
import { Text, View } from "react-native";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import { useAuth } from "@/lib/auth";
import { BrandMark, Loader, PrimaryButton, Screen, Subtitle, Title } from "@/components/ui";
import { colors, fonts } from "@/lib/theme";

/** A1 — Entrada */
export default function WelcomeScreen() {
  const { user, loading } = useAuth();

  if (loading) return <Loader />;

  if (user?.role === "PRESTADOR" || user?.role === "GERENTE" || user?.role === "ADMIN") {
    return <Redirect href="/(prestador)" />;
  }
  if (user?.role === "CONTRATANTE") {
    return <Redirect href="/(contratante)" />;
  }
  if (user) {
    return <Redirect href="/login" />;
  }

  return (
    <Screen ink style={{ justifyContent: "flex-end", paddingBottom: 48 }}>
      <Animated.View entering={FadeInDown.duration(500)} style={{ flex: 1, justifyContent: "center" }}>
        <BrandMark light />
        <Title light style={{ fontSize: 34, lineHeight: 40, marginTop: 24 }}>
          Quebrou? Alguém resolve hoje.
        </Title>
        <Subtitle light>
          Ofícios confiáveis em Foz do Iguaçu. Prestadores verificados, pagamento na plataforma.
        </Subtitle>
      </Animated.View>
      <Animated.View entering={FadeInUp.delay(200).duration(450)}>
        <PrimaryButton label="Pedir um serviço" onPress={() => router.push("/login?role=contratante")} />
        <PrimaryButton
          label="Sou prestador · tenho um código"
          variant="ghost"
          onPress={() => router.push("/prestador-codigo")}
        />
        <Text
          onPress={() => router.push("/login")}
          style={{
            textAlign: "center",
            marginTop: 16,
            color: colors.cream + "99",
            fontFamily: fonts.bodySemi,
          }}
        >
          Já tenho conta
        </Text>
      </Animated.View>
    </Screen>
  );
}
