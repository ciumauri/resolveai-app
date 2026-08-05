import { useEffect, useState } from "react";
import { Platform, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { createQuote, getServiceRequest, previewFee, type ServiceRequest } from "@/lib/api";
import {
  AlertPopup,
  Card,
  Chip,
  Field,
  Label,
  Loader,
  PrimaryButton,
  Screen,
  SplitLivePanel,
  StatusPill,
  Subtitle,
  Title,
} from "@/components/ui";
import { colors, fonts, urgencyLabel } from "@/lib/theme";

/** B4 — Enviar orçamento · split ao vivo */
export default function OrcarScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [req, setReq] = useState<ServiceRequest | null>(null);
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [split, setSplit] = useState<{
    platform_fee: string;
    referral_fee: string;
    provider_net: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState<{ title: string; message: string } | null>(null);

  useEffect(() => {
    getServiceRequest(id)
      .then(setReq)
      .catch((e) => setAlert({ title: "Erro", message: e.message }));
  }, [id]);

  useEffect(() => {
    const n = Number(String(amount).replace(",", "."));
    if (!n || n <= 0) {
      setSplit(null);
      return;
    }
    const t = setTimeout(() => {
      previewFee(n)
        .then((f) =>
          setSplit({
            platform_fee: String(f.platform_fee),
            referral_fee: String(f.referral_fee),
            provider_net: String(f.provider_net),
          })
        )
        .catch(() => setSplit(null));
    }, 250);
    return () => clearTimeout(t);
  }, [amount]);

  const onSubmit = async () => {
    const n = Number(String(amount).replace(",", "."));
    if (!n || n <= 0) {
      setAlert({ title: "Valor inválido", message: "Informe o valor do orçamento." });
      return;
    }
    setBusy(true);
    try {
      await createQuote(id, { amount: n, message: message.trim() || undefined });
      setAlert({ title: "Enviado", message: "Orçamento enviado ao contratante." });
    } catch (e) {
      setAlert({
        title: "Erro",
        message: e instanceof Error ? e.message : "Falha ao enviar orçamento.",
      });
    } finally {
      setBusy(false);
    }
  };

  if (!req) return <Loader />;

  const gross = Number(String(amount).replace(",", ".")) || 0;

  return (
    <Screen scroll>
      <Title>Orçar</Title>
      <Subtitle>
        {req.title || req.category_name} · {req.city_name}
      </Subtitle>

      <Card>
        <StatusPill label={urgencyLabel(req.urgency)} tone="hot" />
        <Text style={{ fontFamily: fonts.body, color: colors.ink, marginTop: 10 }}>
          {req.description}
        </Text>
        <Text style={{ fontFamily: fonts.body, color: colors.muted, marginTop: 8 }}>
          {req.address_text}
          {req.neighborhood ? ` · ${req.neighborhood}` : ""}
        </Text>
      </Card>

      <Label>Valor ao cliente (R$)</Label>
      <Field
        placeholder="180"
        keyboardType={Platform.OS === "web" ? "default" : "decimal-pad"}
        inputMode="decimal"
        value={amount}
        onChangeText={(t) => setAmount(t.replace(/[^\d.,]/g, ""))}
        autoCorrect={false}
      />
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {["150", "180", "240", "320"].map((v) => (
          <Chip key={v} label={`R$ ${v}`} active={amount === v} onPress={() => setAmount(v)} />
        ))}
      </View>

      <Label>Mensagem (opcional)</Label>
      <Field
        placeholder="Posso ir hoje à tarde…"
        value={message}
        onChangeText={setMessage}
        multiline
        numberOfLines={5}
        scrollEnabled={false}
        style={{ minHeight: 120 }}
      />

      {split && (
        <SplitLivePanel
          gross={gross}
          provider={Number(split.provider_net)}
          platform={Number(split.platform_fee)}
          referral={Number(split.referral_fee)}
        />
      )}

      <PrimaryButton
        label={busy ? "…" : "Enviar orçamento"}
        onPress={onSubmit}
        disabled={busy || !gross}
      />
      <PrimaryButton
        label="Chat (em breve)"
        variant="outline"
        onPress={() =>
          setAlert({ title: "Em breve", message: "Chat em tempo real virá depois." })
        }
      />

      <AlertPopup
        visible={!!alert}
        title={alert?.title ?? ""}
        message={alert?.message ?? ""}
        onClose={() => {
          const go = alert?.title === "Enviado";
          setAlert(null);
          if (go) router.replace("/(prestador)");
        }}
      />
    </Screen>
  );
}
