import { useEffect, useState } from "react";
import { Alert, ScrollView, Text } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { getOrderForRequest, getServiceRequest, listQuotes, type ServiceOrder, type ServiceRequest } from "@/lib/api";
import { Card, Loader, PrimaryButton, Screen, Subtitle, Title } from "@/components/ui";
import { colors } from "@/lib/theme";

/** B5 — Job detalhe */
export default function JobDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [req, setReq] = useState<ServiceRequest | null>(null);
  const [order, setOrder] = useState<ServiceOrder | null>(null);
  const [myQuote, setMyQuote] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const r = await getServiceRequest(id);
        setReq(r);
        const quotes = await listQuotes(id);
        if (quotes[0]) setMyQuote(String(quotes[0].amount));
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

  return (
    <Screen>
      <ScrollView>
        <Title>Job</Title>
        <Subtitle>
          {req.title || req.category_name} · {req.status}
        </Subtitle>
        <Card>
          <Text style={{ color: colors.ink }}>{req.description}</Text>
          <Text style={{ color: colors.muted, marginTop: 8 }}>{req.address_text}</Text>
        </Card>
        {myQuote && (
          <Card>
            <Text style={{ fontWeight: "700" }}>Seu orçamento: R$ {Number(myQuote).toFixed(2)}</Text>
          </Card>
        )}
        {order && (
          <Card>
            <Text>Pedido · {order.payment_status}</Text>
            <Text style={{ color: colors.forest, marginTop: 6 }}>
              Seu líquido: R$ {Number(order.provider_net).toFixed(2)}
            </Text>
          </Card>
        )}
        <PrimaryButton
          label="Chat (em breve)"
          variant="outline"
          onPress={() => Alert.alert("Em breve", "Chat ainda não disponível.")}
        />
      </ScrollView>
    </Screen>
  );
}
