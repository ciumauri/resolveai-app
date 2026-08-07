import { Redirect, router } from "expo-router";
import { Text } from "react-native";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import { useAuth } from "@/lib/auth";
import { BrandMark, Loader, PrimaryButton, Screen, Subtitle, Title } from "@/components/ui";
import { useSafeBottomPad } from "@/lib/safe-area";
import { colors, fonts } from "@/lib/theme";

/** A1 — Entrada */
export default function WelcomeScreen() {
  const { user, loading } = useAuth();
  const bottomPad = useSafeBottomPad(40);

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
    <Screen ink style={{ justifyContent: "flex-end", paddingBottom: bottomPad }}>
      <Animated.View entering={FadeInDown.duration(500)} style={{ flex: 1, justifyContent: "center" }}>
        <BrandMark light />
        <Title light style={{ fontSize: 38, lineHeight: 42, marginTop: 24, letterSpacing: -1.2 }}>
          Quebrou? Alguém resolve hoje.
        </Title>
        <Subtitle light>
          Eletricista, encanador, pintor, montador. Prestadores verificados de Foz do Iguaçu.
        </Subtitle>
      </Animated.View>
      <Animated.View entering={FadeInUp.delay(200).duration(450)}>
        <PrimaryButton label="Pedir um serviço" onPress={() => router.push("/login?role=contratante")} />
        <Text
          onPress={() => router.push("/prestador-codigo")}
          style={{
            textAlign: "center",
            marginTop: 20,
            color: colors.cream + "99",
            fontFamily: fonts.bodySemi,
            fontSize: 15,
          }}
        >
          Sou prestador · tenho um código
        </Text>
        <Text
          onPress={() => router.push("/login")}
          style={{
            textAlign: "center",
            marginTop: 14,
            color: colors.cream + "66",
            fontFamily: fonts.body,
            fontSize: 14,
          }}
        >
          Já tenho conta
        </Text>
      </Animated.View>
    </Screen>
  );
}
