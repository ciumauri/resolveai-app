import { Link, Stack } from "expo-router";
import { Text, View } from "react-native";
import { colors } from "@/lib/theme";

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: "Não encontrado" }} />
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.cream }}>
        <Text style={{ fontSize: 18, fontWeight: "700", color: colors.ink }}>Tela não encontrada</Text>
        <Link href="/" style={{ marginTop: 16, color: colors.brand }}>
          Voltar ao início
        </Link>
      </View>
    </>
  );
}
