import { useEffect, useState } from "react";
import { Alert, Linking, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import {
  getOrderForRequest,
  getServiceRequest,
  type ServiceOrder,
  type ServiceRequest,
} from "@/lib/api";
import {
  Card,
  Loader,
  PrimaryButton,
  Screen,
  StatusPill,
  Subtitle,
  Title,
} from "@/components/ui";
import { brl, colors, fonts, spacing } from "@/lib/theme";

/** B5 — Job em execução */
export default function JobDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [req, setReq] = useState<ServiceRequest | null>(null);
  const [order, setOrder] = useState<ServiceOrder | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setReq(await getServiceRequest(id));
        try {
          setOrder(await getOrderForRequest(id));
        } catch {
          /* sem pedido */
        }
      } catch (e) {
        Alert.alert("Erro", e instanceof Error ? e.message : "Falha");
      }
    })();
  }, [id]);

  if (!req) return <Loader />;

  const paid = order?.payment_status === "PAID";
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(req.address_text)}`;

  return (
    <Screen scroll>
      <Title>{req.title || req.category_name || "Job"}</Title>
      <Subtitle>{req.city_name} · {req.status}</Subtitle>

      {paid ? (
        <Card style={{ backgroundColor: colors.forestBg, borderColor: colors.forest }}>
          <StatusPill label="Pago · pode executar" tone="ok" />
          <Text
            style={{
              fontFamily: fonts.display,
              fontSize: 22,
              color: colors.forest,
              marginTop: spacing.sm,
            }}
          >
            {brl(order!.provider_net)} garantidos
          </Text>
          <Text style={{ fontFamily: fonts.body, color: colors.mutedDark, marginTop: 6 }}>
            Liberados na carteira após o cliente confirmar.
          </Text>
        </Card>
      ) : order ? (
        <Card>
          <StatusPill label={order.payment_status} tone="hot" />
          <Text style={{ fontFamily: fonts.body, marginTop: 8 }}>
            Aguardando pagamento do contratante.
          </Text>
        </Card>
      ) : null}

      <Card>
        <Text style={{ fontFamily: fonts.bodySemi, color: colors.muted }}>Endereço</Text>
        <Text style={{ fontFamily: fonts.body, color: colors.ink, marginTop: 4 }}>
          {req.address_text}
        </Text>
        {req.neighborhood ? (
          <Text style={{ fontFamily: fonts.body, color: colors.muted }}>{req.neighborhood}</Text>
        ) : null}
        <Text style={{ fontFamily: fonts.body, color: colors.ink, marginTop: 12 }}>
          {req.description}
        </Text>
      </Card>

      <View style={{ flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1 }}>
          <PrimaryButton label="Rota" variant="ink" onPress={() => Linking.openURL(mapsUrl)} />
        </View>
        <View style={{ flex: 1 }}>
          <PrimaryButton
            label="Ligar"
            variant="outline"
            onPress={() => Alert.alert("Em breve", "Telefone do cliente ainda não está na API.")}
          />
        </View>
      </View>

      <Card>
        <Text style={{ fontFamily: fonts.bodySemi }}>Fotos Antes / Depois</Text>
        <Text style={{ fontFamily: fonts.body, color: colors.muted, marginTop: 6 }}>
          Em breve: a foto “depois” libera a conclusão do job.
        </Text>
      </Card>

      <PrimaryButton
        label="Marcar como concluído"
        variant="forest"
        onPress={() =>
          Alert.alert("Em breve", "Confirmação de conclusão pelo prestador chega na próxima versão.")
        }
      />
      <PrimaryButton
        label="Chat (em breve)"
        variant="outline"
        onPress={() => Alert.alert("Em breve", "Chat ainda não disponível.")}
      />
    </Screen>
  );
}
