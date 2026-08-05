import { useCallback, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { getOrderForRequest, type ServiceOrder } from "@/lib/api";
import {
  Card,
  Loader,
  PrimaryButton,
  Screen,
  SplitBar,
  Subtitle,
  Title,
} from "@/components/ui";
import { brl, colors, fonts, spacing } from "@/lib/theme";

/** A9 — Recibo · split visível */
export default function ReciboScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [order, setOrder] = useState<ServiceOrder | null>(null);
  const [stars, setStars] = useState(5);

  useFocusEffect(
    useCallback(() => {
      getOrderForRequest(id)
        .then(setOrder)
        .catch((e) => Alert.alert("Erro", e.message));
    }, [id])
  );

  if (!order) return <Loader />;

  return (
    <Screen scroll>
      <Title>Resolvido</Title>
      <Subtitle>Você confirmou a conclusão. O valor foi liberado na carteira do prestador.</Subtitle>

      <Card>
        <Text style={{ fontFamily: fonts.bodySemi, color: colors.muted }}>Total pago</Text>
        <Text style={{ fontFamily: fonts.displayBlack, fontSize: 32, color: colors.ink }}>
          {brl(order.gross_amount)}
        </Text>
        <View style={{ marginTop: spacing.md }}>
          <SplitBar />
        </View>
        <Text style={{ fontFamily: fonts.body, color: colors.muted, marginTop: 10, fontSize: 13 }}>
          Prestador {brl(order.provider_net)} · Indicador {brl(order.referral_fee)} · Plataforma{" "}
          {brl(order.platform_fee)}
        </Text>
      </Card>

      <Card>
        <Text style={{ fontFamily: fonts.bodySemi, marginBottom: 8 }}>Como foi o serviço?</Text>
        <View style={{ flexDirection: "row", gap: 8 }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable key={n} onPress={() => setStars(n)}>
              <Text style={{ fontSize: 28, color: n <= stars ? colors.brand : colors.border }}>
                ★
              </Text>
            </Pressable>
          ))}
        </View>
        <PrimaryButton
          label="Enviar avaliação"
          variant="ink"
          onPress={() => {
            Alert.alert("Obrigado!", "Avaliação registrada neste dispositivo (API em breve).");
            router.replace("/(contratante)");
          }}
        />
      </Card>

      <PrimaryButton label="Voltar ao início" variant="outline" onPress={() => router.replace("/(contratante)")} />
    </Screen>
  );
}
