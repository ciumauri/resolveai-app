import { useEffect, useState } from "react";
import { Alert, Linking, Share, Text } from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/lib/auth";
import { getMyInvite } from "@/lib/api";
import { Card, PrimaryButton, Screen, Subtitle, Title } from "@/components/ui";
import { colors, fonts } from "@/lib/theme";

export default function PrestadorConta() {
  const { user, logout } = useAuth();
  const [invite, setInvite] = useState<{ code: string; message: string; whatsapp_url: string } | null>(
    null
  );

  useEffect(() => {
    getMyInvite()
      .then(setInvite)
      .catch(() => setInvite(null));
  }, []);

  const roleLabel = user?.role === "GERENTE" ? "Gerente · também presta" : "Prestador Resolveaí";

  return (
    <Screen scroll>
      <Title>Conta</Title>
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
          {roleLabel}
        </Text>
      </Card>

      {invite ? (
        <Card hot>
          <Title style={{ fontSize: 18 }}>Indicar</Title>
          <Subtitle style={{ marginBottom: 8 }}>
            Código <Text style={{ fontFamily: fonts.display }}>{invite.code}</Text> — 10% para você
            em cada serviço pago do indicado.
          </Subtitle>
          <PrimaryButton
            label="Compartilhar"
            onPress={async () => {
              try {
                await Share.share({ message: invite.message });
              } catch {
                Alert.alert("Código", invite.code);
              }
            }}
          />
          <PrimaryButton
            label="WhatsApp"
            variant="forest"
            onPress={() => Linking.openURL(invite.whatsapp_url)}
          />
        </Card>
      ) : null}

      {!user?.city_id && user?.role === "GERENTE" ? (
        <Subtitle>
          Para atender demandas, peça ao admin para vincular cidade e categorias.
        </Subtitle>
      ) : null}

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
