import { useEffect, useRef, useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { checkoutPix, confirmPix, getOrder, payManual, type ServiceOrder } from "@/lib/api";
import { getPaymentPrefs } from "@/lib/account";
import {
  AlertPopup,
  Field,
  Label,
  Loader,
  PrimaryButton,
  Screen,
} from "@/components/ui";
import { brl, colors, fonts, spacing } from "@/lib/theme";

/** A7 — Checkout PIX / cartão (hi-fi) */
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
  const [alert, setAlert] = useState<{ title: string; message: string } | null>(null);
  const paidRef = useRef(false);

  useEffect(() => {
    getOrder(orderId)
      .then(setOrder)
      .catch((e) => setAlert({ title: "Erro", message: e.message }));
    getPaymentPrefs().then((p) => {
      if (p.holder_name) {
        const parts = p.holder_name.trim().split(/\s+/);
        if (parts[0]) setFirst(parts[0]);
        if (parts.length > 1) setLast(parts.slice(1).join(" "));
      }
      if (p.pix_type === "CPF" && p.pix_key) setDoc(p.pix_key);
    });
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
      setAlert({
        title: "PIX gerado",
        message: "Pague no app do banco com o QR ou o código copia e cola.",
      });
    } catch (e) {
      setAlert({
        title: "PIX indisponível",
        message: e instanceof Error ? e.message : "Use pagamento manual",
      });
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
      setAlert({
        title: "Ainda não pago",
        message: e instanceof Error ? e.message : "Tente de novo",
      });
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
      setAlert({ title: "Erro", message: e instanceof Error ? e.message : "Falha" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll>
      <Text
        style={{
          fontFamily: fonts.displayBlack,
          fontSize: 28,
          letterSpacing: -0.8,
          color: colors.ink,
          marginBottom: spacing.md,
        }}
      >
        Pagamento
      </Text>

      <View
        style={{
          backgroundColor: colors.ink,
          borderRadius: 16,
          padding: 20,
          marginBottom: spacing.md,
        }}
      >
        <Text
          style={{
            fontFamily: fonts.bodySemi,
            fontSize: 11,
            letterSpacing: 1.2,
            color: colors.cream + "99",
          }}
        >
          TOTAL DO SERVIÇO
        </Text>
        <Text
          style={{
            fontFamily: fonts.displayBlack,
            fontSize: 40,
            color: colors.cream,
            marginTop: 8,
            letterSpacing: -1,
          }}
        >
          {brl(order.gross_amount)}
        </Text>
        <Text style={{ fontFamily: fonts.body, color: colors.cream + "99", marginTop: 6, fontSize: 13 }}>
          Sem taxa extra para você.
        </Text>
      </View>

      <Text
        style={{
          fontFamily: fonts.bodySemi,
          fontSize: 11,
          letterSpacing: 1.2,
          textTransform: "uppercase",
          color: colors.muted,
          marginBottom: 10,
        }}
      >
        Forma de pagamento
      </Text>

      <PayRadio
        active={method === "pix"}
        title="PIX"
        subtitle="Confirmação na hora"
        onPress={() => setMethod("pix")}
      />
      <PayRadio
        active={method === "card"}
        title="Cartão de crédito"
        subtitle="Até 3x sem juros · em breve"
        onPress={() => setMethod("card")}
      />

      <View
        style={{
          backgroundColor: colors.white,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: 14,
          padding: 16,
          marginBottom: spacing.md,
          marginTop: 4,
        }}
      >
        <Text style={{ fontFamily: fonts.bodySemi, color: colors.ink, marginBottom: 6 }}>
          Valor retido pela Resolveaí
        </Text>
        <Text style={{ fontFamily: fonts.body, color: colors.mutedDark, lineHeight: 20, fontSize: 14 }}>
          Só liberamos ao prestador depois que você confirmar a conclusão do serviço.
        </Text>
      </View>

      {method === "card" ? (
        <View
          style={{
            backgroundColor: colors.white,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 14,
            padding: 16,
            marginBottom: spacing.md,
          }}
        >
          <Text style={{ fontFamily: fonts.body, color: colors.mutedDark, lineHeight: 20 }}>
            Cartão entra na próxima onda. Use PIX agora — mesma retenção até você confirmar.
          </Text>
          <PrimaryButton label="Usar PIX agora" onPress={() => setMethod("pix")} />
        </View>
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

      <AlertPopup
        visible={!!alert}
        title={alert?.title ?? ""}
        message={alert?.message ?? ""}
        onClose={() => setAlert(null)}
      />
    </Screen>
  );
}

function PayRadio({
  active,
  title,
  subtitle,
  onPress,
}: {
  active: boolean;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        backgroundColor: colors.white,
        borderWidth: active ? 1.5 : 1,
        borderColor: active ? colors.ink : colors.border,
        borderRadius: 14,
        padding: 16,
        marginBottom: 10,
      }}
    >
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: 11,
          borderWidth: active ? 6 : 1.5,
          borderColor: active ? colors.brand : "#A79E92",
          backgroundColor: colors.white,
        }}
      />
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 16, color: colors.ink }}>{title}</Text>
        <Text style={{ fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginTop: 2 }}>
          {subtitle}
        </Text>
      </View>
    </Pressable>
  );
}
