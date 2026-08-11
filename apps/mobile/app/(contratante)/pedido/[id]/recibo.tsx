import { useCallback, useState } from "react";
import { Text } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { getOrderForRequest, type ServiceOrder } from "@/lib/api";
import { ReviewForm } from "@/components/review-form";
import {
  AlertPopup,
  Card,
  Loader,
  PrimaryButton,
  Screen,
  Subtitle,
  Title,
} from "@/components/ui";
import { brl, colors, fonts } from "@/lib/theme";

/** A9 — Recibo do cliente (total pago + avaliação) */
export default function ReciboScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [order, setOrder] = useState<ServiceOrder | null>(null);
  const [alert, setAlert] = useState<{ title: string; message: string } | null>(null);

  useFocusEffect(
    useCallback(() => {
      getOrderForRequest(id)
        .then(setOrder)
        .catch((e) => setAlert({ title: "Erro", message: e.message }));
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
      </Card>

      <ReviewForm
        orderId={order.id}
        title="Como foi o prestador?"
        subtitle="Sua nota fica no perfil dele e ajuda a rede Resolveaí."
      />

      <PrimaryButton
        label="Voltar ao início"
        variant="outline"
        onPress={() => router.replace("/(contratante)")}
      />

      <AlertPopup
        visible={!!alert}
        title={alert?.title ?? ""}
        message={alert?.message ?? ""}
        onClose={() => setAlert(null)}
      />
    </Screen>
  );
}
