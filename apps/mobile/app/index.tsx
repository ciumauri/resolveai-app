import { Redirect } from "expo-router";
import { useAuth } from "@/lib/auth";
import { BrandMark, Loader, PrimaryButton, Screen, Subtitle } from "@/components/ui";
import { View } from "react-native";
import { router } from "expo-router";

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
    <Screen style={{ justifyContent: "center" }}>
      <BrandMark />
      <Subtitle>Serviços na sua cidade. Começando em Foz do Iguaçu.</Subtitle>
      <View style={{ gap: 8, marginTop: 16 }}>
        <PrimaryButton label="Sou contratante" onPress={() => router.push("/login?role=contratante")} />
        <PrimaryButton
          label="Sou prestador"
          variant="ink"
          onPress={() => router.push("/prestador-codigo")}
        />
        <PrimaryButton label="Já tenho conta" variant="outline" onPress={() => router.push("/login")} />
      </View>
    </Screen>
  );
}
