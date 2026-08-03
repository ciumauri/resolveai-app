import { useState } from "react";
import { Alert, Image, ScrollView, Text } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { checkoutPix, payManual } from "@/lib/api";
import { Field, PrimaryButton, Screen, Subtitle, Title } from "@/components/ui";
import { colors } from "@/lib/theme";

/** A7 — Checkout PIX + fallback manual */
export default function CheckoutScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [doc, setDoc] = useState("");
  const [qr, setQr] = useState<string | null>(null);
  const [copy, setCopy] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onPix = async () => {
    setBusy(true);
    try {
      const res = await checkoutPix(orderId, {
        payer_first_name: first,
        payer_last_name: last,
        payer_document_type: "CPF",
        payer_document_number: doc,
      });
      setQr(res.qr_code_base64 || null);
      setCopy(res.qr_code || null);
      Alert.alert("PIX gerado", "Pague no app do banco.");
    } catch (e) {
      Alert.alert("PIX indisponível", e instanceof Error ? e.message : "Use pagamento manual");
    } finally {
      setBusy(false);
    }
  };

  const onManual = async () => {
    setBusy(true);
    try {
      await payManual(orderId);
      Alert.alert("Pago", "Pagamento confirmado (sandbox)");
      router.replace("/(contratante)/pedidos");
    } catch (e) {
      Alert.alert("Erro", e instanceof Error ? e.message : "Falha");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <ScrollView>
        <Title>Checkout</Title>
        <Subtitle>Pague na plataforma — split 10/10/80 automático.</Subtitle>
        <Field placeholder="Nome" value={first} onChangeText={setFirst} />
        <Field placeholder="Sobrenome" value={last} onChangeText={setLast} />
        <Field placeholder="CPF" value={doc} onChangeText={setDoc} keyboardType="number-pad" />
        <PrimaryButton label={busy ? "…" : "Gerar PIX"} onPress={onPix} disabled={busy} />
        {qr ? (
          <Image
            source={{ uri: `data:image/png;base64,${qr}` }}
            style={{ width: 200, height: 200, alignSelf: "center", marginVertical: 16 }}
          />
        ) : null}
        {copy ? (
          <Text selectable style={{ color: colors.muted, fontSize: 12, marginBottom: 12 }}>
            {copy}
          </Text>
        ) : null}
        <PrimaryButton
          label="Pagamento manual (sandbox)"
          variant="outline"
          onPress={onManual}
          disabled={busy}
        />
      </ScrollView>
    </Screen>
  );
}
