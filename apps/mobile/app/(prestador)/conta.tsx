import { useEffect, useState } from "react";
import { Alert, Linking, Share, View } from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/lib/auth";
import { getMyInvite } from "@/lib/api";
import { PrimaryButton, Screen, Subtitle, Title } from "@/components/ui";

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
    <Screen>
      <Title>Conta</Title>
      <Subtitle>{user?.email}</Subtitle>
      <Subtitle>{roleLabel}</Subtitle>

      {invite ? (
        <View style={{ marginTop: 20, gap: 8 }}>
          <Title>Indicar</Title>
          <Subtitle>
            Seu código {invite.code}. Quem se cadastrar com ele gera 10% para você em cada serviço pago.
          </Subtitle>
          <PrimaryButton
            label="Copiar / compartilhar"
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
        </View>
      ) : null}

      {!user?.city_id && user?.role === "GERENTE" ? (
        <View style={{ marginTop: 16 }}>
          <Subtitle>
            Para atender demandas, peça ao admin para vincular cidade e categorias.
          </Subtitle>
        </View>
      ) : null}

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
