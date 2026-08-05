import { Text } from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/lib/auth";
import { Card, PrimaryButton, Screen, Subtitle, Title } from "@/components/ui";
import { colors, fonts } from "@/lib/theme";

/** Conta do contratante */
export default function ContaScreen() {
  const { user, logout } = useAuth();

  return (
    <Screen scroll>
      <Title>Conta</Title>
      <Subtitle>Seus dados nesta cidade.</Subtitle>
      <Card>
        <Text style={{ fontFamily: fonts.bodySemi, color: colors.muted, fontSize: 11 }}>E-MAIL</Text>
        <Text style={{ fontFamily: fonts.display, fontSize: 18, marginTop: 4 }}>{user?.email}</Text>
        <Text style={{ fontFamily: fonts.body, color: colors.muted, marginTop: 8 }}>
          Papel · {user?.role}
        </Text>
      </Card>
      <PrimaryButton
        label="Sair"
        variant="outline"
        onPress={async () => {
          await logout();
          router.replace("/");
        }}
      />
    </Screen>
  );
}
