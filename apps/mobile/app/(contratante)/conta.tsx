import { Text } from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/lib/auth";
import { Card, PrimaryButton, Screen, Subtitle, Title } from "@/components/ui";
import { colors, fonts } from "@/lib/theme";

const ROLE_LABEL: Record<string, string> = {
  CONTRATANTE: "Contratante",
  PRESTADOR: "Prestador",
  GERENTE: "Gerente",
  ADMIN: "Admin",
};

/** Conta do contratante */
export default function ContaScreen() {
  const { user, logout } = useAuth();

  return (
    <Screen scroll>
      <Title>Conta</Title>
      <Subtitle>Seus dados nesta cidade.</Subtitle>
      <Card>
        <Text style={{ fontFamily: fonts.bodySemi, color: colors.muted, fontSize: 11 }}>E-mail</Text>
        <Text
          selectable
          numberOfLines={2}
          ellipsizeMode="middle"
          style={{
            fontFamily: fonts.body,
            fontSize: 14,
            lineHeight: 20,
            color: colors.ink,
            marginTop: 6,
          }}
        >
          {user?.email}
        </Text>
        <Text style={{ fontFamily: fonts.body, color: colors.muted, marginTop: 10, fontSize: 13 }}>
          Papel · {ROLE_LABEL[user?.role || ""] || user?.role}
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
