import { useEffect, useRef, useState, type ComponentProps } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { checkoutPix, confirmPix, getOrder, payManual, type ServiceOrder } from "@/lib/api";
import { getPaymentPrefs } from "@/lib/account";
import {
  AlertPopup,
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
import { brl, colors, fonts, radius, spacing } from "@/lib/theme";

function PayMethodCard({
  active,
  title,
  subtitle,
  icon,
  onPress,
  disabled,
}: {
  active: boolean;
  title: string;
  subtitle: string;
  icon: ComponentProps<typeof Ionicons>["name"];
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        {
          flex: 1,
          minHeight: 112,
          borderRadius: radius.lg,
          borderWidth: 2,
          borderColor: active ? colors.ink : colors.borderStrong,
          backgroundColor: active ? colors.ink : colors.white,
          padding: spacing.md,
          opacity: disabled ? 0.55 : pressed ? 0.92 : 1,
          justifyContent: "space-between",
        },
      ]}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 12,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: active ? "rgba(255,255,255,0.12)" : colors.cream,
        }}
      >
        <Ionicons name={icon} size={22} color={active ? colors.cream : colors.ink} />
      </View>
      <View>
        <Text
          style={{
            fontFamily: fonts.display,
            fontSize: 16,
            color: active ? colors.cream : colors.ink,
            marginTop: 10,
          }}
        >
          {title}
        </Text>
        <Text
          style={{
            fontFamily: fonts.body,
            fontSize: 12,
            color: active ? colors.cream + "B3" : colors.muted,
            marginTop: 2,
          }}
        >
          {subtitle}
        </Text>
      </View>
    </Pressable>
  );
}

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
      setAlert({ title: "PIX gerado", message: "Pague no app do banco com o QR ou o código copia e cola." });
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
      <Title>Checkout</Title>
      <Subtitle>Sem taxa extra para você. O split fica no ledger da plataforma.</Subtitle>

      <Card hot>
        <Text style={{ fontFamily: fonts.bodySemi, color: colors.muted }}>Total</Text>
        <Text style={{ fontFamily: fonts.displayBlack, fontSize: 32 }}>{brl(order.gross_amount)}</Text>
      </Card>

      <Card>
        <Text style={{ fontFamily: fonts.bodySemi, color: colors.forest }}>Valor retido</Text>
        <Text style={{ fontFamily: fonts.body, color: colors.mutedDark, marginTop: 6, lineHeight: 20 }}>
          O dinheiro fica guardado na plataforma até você confirmar que o serviço foi concluído.
        </Text>
      </Card>

      <Label>Forma de pagamento</Label>
      <View style={{ flexDirection: "row", gap: 10, marginBottom: spacing.md }}>
        <PayMethodCard
          active={method === "pix"}
          title="PIX"
          subtitle="Aprovação rápida"
          icon="qr-code-outline"
          onPress={() => setMethod("pix")}
        />
        <PayMethodCard
          active={method === "card"}
          title="Cartão"
          subtitle="Em breve"
          icon="card-outline"
          onPress={() => setMethod("card")}
        />
      </View>

      {method === "card" ? (
        <Card>
          <StatusPill label="Em breve" tone="brand" />
          <Text style={{ fontFamily: fonts.bodySemi, color: colors.ink, marginTop: 10, fontSize: 16 }}>
            Cartão de crédito / débito
          </Text>
          <Text style={{ fontFamily: fonts.body, color: colors.muted, marginTop: 8, lineHeight: 20 }}>
            O checkout com cartão (Stripe) entra na próxima onda. O valor também fica retido até você
            confirmar o serviço — mesma regra do PIX.
          </Text>
          <PrimaryButton
            label="Usar PIX agora"
            onPress={() => setMethod("pix")}
          />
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

      <AlertPopup
        visible={!!alert}
        title={alert?.title ?? ""}
        message={alert?.message ?? ""}
        onClose={() => setAlert(null)}
      />
    </Screen>
  );
}
