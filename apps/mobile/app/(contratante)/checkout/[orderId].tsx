import { useEffect, useRef, useState } from "react";
import { Alert, Image, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { checkoutPix, confirmPix, getOrder, payManual, type ServiceOrder } from "@/lib/api";
import {
  Card,
  Field,
  Label,
  Loader,
  PrimaryButton,
  Screen,
  StatusPill,
  Subtitle,
  Title,
} from "@/components/ui";
import { brl, colors, fonts, spacing } from "@/lib/theme";

/** A7 — Checkout PIX / cartão */
export default function CheckoutScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const [order, setOrder] = useState<ServiceOrder | null>(null);
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [doc, setDoc] = useState("");
  const [method, setMethod] = useState<"pix" | "card">("pix");
  const [qr, setQr] = useState<string | null>(null);
  const [copy, setCopy] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [waitingPix, setWaitingPix] = useState(false);
  const paidRef = useRef(false);

  useEffect(() => {
    getOrder(orderId)
      .then(setOrder)
      .catch((e) => Alert.alert("Erro", e.message));
  }, [orderId]);

  useEffect(() => {
    if (!waitingPix || !orderId) return;
    const tick = async () => {
      if (paidRef.current) return;
      try {
        const o = await getOrder(orderId);
        if (o.payment_status === "PAID") {
          paidRef.current = true;
          setWaitingPix(false);
          router.replace(`/(contratante)/pedido/${o.request_id}/andamento`);
        }
      } catch {
        /* poll */
      }
    };
    tick();
    const id = setInterval(tick, 3500);
    return () => clearInterval(id);
  }, [waitingPix, orderId]);

  if (!order) return <Loader />;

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
      Alert.alert("PIX gerado", "Pague no app do banco.");
    } catch (e) {
      Alert.alert("PIX indisponível", e instanceof Error ? e.message : "Use pagamento manual");
    } finally {
      setBusy(false);
    }
  };

  const onConfirmPix = async () => {
    setBusy(true);
    try {
      const o = await confirmPix(orderId);
      paidRef.current = true;
      setWaitingPix(false);
      router.replace(`/(contratante)/pedido/${o.request_id}/andamento`);
    } catch (e) {
      Alert.alert("Ainda não pago", e instanceof Error ? e.message : "Tente de novo");
    } finally {
      setBusy(false);
    }
  };

  const onManual = async () => {
    setBusy(true);
    try {
      const o = await payManual(orderId);
      router.replace(`/(contratante)/pedido/${o.request_id}/andamento`);
    } catch (e) {
      Alert.alert("Erro", e instanceof Error ? e.message : "Falha");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll>
      <Title>Checkout</Title>
      <Subtitle>Sem taxa extra para você. O split fica no ledger da plataforma.</Subtitle>

      <Card hot>
        <Text style={{ fontFamily: fonts.bodySemi, color: colors.muted }}>Total</Text>
        <Text style={{ fontFamily: fonts.displayBlack, fontSize: 32 }}>{brl(order.gross_amount)}</Text>
      </Card>

      <Card>
        <Text style={{ fontFamily: fonts.bodySemi, color: colors.forest }}>Escrow</Text>
        <Text style={{ fontFamily: fonts.body, color: colors.mutedDark, marginTop: 6, lineHeight: 20 }}>
          O valor fica retido na plataforma até você confirmar a conclusão do serviço.
        </Text>
      </Card>

      <View style={{ flexDirection: "row", gap: 8, marginBottom: spacing.md }}>
        <PrimaryButton
          label="PIX"
          variant={method === "pix" ? "ink" : "outline"}
          onPress={() => setMethod("pix")}
        />
        <PrimaryButton
          label="Cartão"
          variant={method === "card" ? "ink" : "outline"}
          onPress={() => setMethod("card")}
        />
      </View>

      {method === "card" ? (
        <Card>
          <StatusPill label="Em breve" tone="neutral" />
          <Text style={{ fontFamily: fonts.body, color: colors.muted, marginTop: 8 }}>
            Cartão (Stripe) chega na evolução. Use PIX ou pagamento manual no sandbox.
          </Text>
        </Card>
      ) : (
        <>
          <Label>Nome</Label>
          <Field placeholder="Nome" value={first} onChangeText={setFirst} />
          <Label>Sobrenome</Label>
          <Field placeholder="Sobrenome" value={last} onChangeText={setLast} />
          <Label>CPF</Label>
          <Field
            placeholder="000.000.000-00"
            value={doc}
            onChangeText={setDoc}
            keyboardType="number-pad"
          />
          <PrimaryButton
            label={busy ? "…" : `Pagar ${brl(order.gross_amount)} com PIX`}
            onPress={onPix}
            disabled={busy}
          />
          {qr ? (
            <Image
              source={{ uri: `data:image/png;base64,${qr}` }}
              style={{ width: 200, height: 200, alignSelf: "center", marginVertical: 16 }}
            />
          ) : null}
          {copy ? (
            <Text
              selectable
              style={{
                fontFamily: fonts.body,
                color: colors.muted,
                fontSize: 12,
                marginBottom: 12,
              }}
            >
              {copy}
            </Text>
          ) : null}
          {waitingPix ? (
            <>
              <Text
                style={{
                  fontFamily: fonts.body,
                  color: colors.muted,
                  textAlign: "center",
                  marginBottom: 8,
                }}
              >
                Aguardando confirmação…
              </Text>
              <PrimaryButton
                label={busy ? "…" : "Já paguei — confirmar"}
                onPress={onConfirmPix}
                disabled={busy}
              />
            </>
          ) : null}
        </>
      )}

      <PrimaryButton
        label="Pagamento manual (sandbox)"
        variant="outline"
        onPress={onManual}
        disabled={busy}
      />
    </Screen>
  );
}
