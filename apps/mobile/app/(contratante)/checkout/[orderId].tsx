import { useEffect, useRef, useState } from "react";
import { Alert, Image, ScrollView, Text } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { checkoutPix, confirmPix, getOrder, payManual } from "@/lib/api";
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
  const [waitingPix, setWaitingPix] = useState(false);
  const paidRef = useRef(false);

  useEffect(() => {
    if (!waitingPix || !orderId) return;
    const tick = async () => {
      if (paidRef.current) return;
      try {
        const order = await getOrder(orderId);
        if (order.payment_status === "PAID") {
          paidRef.current = true;
          setWaitingPix(false);
          Alert.alert("Pago", "PIX confirmado.");
          router.replace("/(contratante)/pedidos");
        }
      } catch {
        /* poll silencioso */
      }
    };
    tick();
    const id = setInterval(tick, 3500);
    return () => clearInterval(id);
  }, [waitingPix, orderId]);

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
      setWaitingPix(true);
      Alert.alert("PIX gerado", "Pague no app do banco. Aguardamos a confirmação.");
    } catch (e) {
      Alert.alert("PIX indisponível", e instanceof Error ? e.message : "Use pagamento manual");
    } finally {
      setBusy(false);
    }
  };

  const onConfirmPix = async () => {
    setBusy(true);
    try {
      await confirmPix(orderId);
      paidRef.current = true;
      setWaitingPix(false);
      Alert.alert("Pago", "PIX confirmado.");
      router.replace("/(contratante)/pedidos");
    } catch (e) {
      Alert.alert("Ainda não pago", e instanceof Error ? e.message : "Tente de novo em instantes");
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
        <Subtitle>Pague na plataforma — split automático no ledger.</Subtitle>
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
        {waitingPix ? (
          <>
            <Text style={{ color: colors.muted, fontSize: 13, marginBottom: 8, textAlign: "center" }}>
              Aguardando confirmação do pagamento…
            </Text>
            <PrimaryButton
              label={busy ? "…" : "Já paguei — confirmar"}
              onPress={onConfirmPix}
              disabled={busy}
            />
          </>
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
