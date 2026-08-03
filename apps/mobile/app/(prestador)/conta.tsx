import { View } from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/lib/auth";
import { PrimaryButton, Screen, Subtitle, Title } from "@/components/ui";

export default function PrestadorConta() {
  const { user, logout } = useAuth();

  return (
    <Screen>
      <Title>Conta</Title>
      <Subtitle>{user?.email}</Subtitle>
      <Subtitle>Prestador Resolveaí</Subtitle>
      <View style={{ marginTop: 24 }}>
        <PrimaryButton
          label="Sair"
          variant="outline"
          onPress={async () => {
            await logout();
            router.replace("/");
          }}
        />
      </View>
    </Screen>
  );
}
