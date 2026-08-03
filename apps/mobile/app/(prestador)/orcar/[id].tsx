import { useEffect, useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { createQuote, getServiceRequest, previewFee, type ServiceRequest } from "@/lib/api";
import { Card, Field, Loader, PrimaryButton, Screen, Subtitle, Title } from "@/components/ui";
import { colors } from "@/lib/theme";

/** B4 — Orçar com split ao vivo */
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

  useEffect(() => {
    getServiceRequest(id)
      .then(setReq)
      .catch((e) => Alert.alert("Erro", e.message));
  }, [id]);

  useEffect(() => {
    const n = Number(amount);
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
    setBusy(true);
    try {
      await createQuote(id, { amount: Number(amount), message: message || undefined });
      Alert.alert("Enviado", "Orçamento enviado ao contratante");
      router.back();
    } catch (e) {
      Alert.alert("Erro", e instanceof Error ? e.message : "Falha");
    } finally {
      setBusy(false);
    }
  };

  if (!req) return <Loader />;

  return (
    <Screen>
      <ScrollView>
        <Title>Orçar</Title>
        <Subtitle>
          {req.title || req.category_name} · {req.city_name}
        </Subtitle>
        <Card>
          <Text style={{ color: colors.ink }}>{req.description}</Text>
          <Text style={{ color: colors.muted, marginTop: 8 }}>{req.address_text}</Text>
        </Card>
        <Field
          placeholder="Valor (R$)"
          keyboardType="decimal-pad"
          value={amount}
          onChangeText={setAmount}
        />
        <Field
          placeholder="Mensagem (opcional)"
          value={message}
          onChangeText={setMessage}
          multiline
        />
        {split && (
          <Card>
            <Text style={{ fontWeight: "700", color: colors.forest }}>
              Você recebe R$ {Number(split.provider_net).toFixed(2)}
            </Text>
            <Text style={{ color: colors.muted, marginTop: 6, fontSize: 13 }}>
              Plataforma R$ {Number(split.platform_fee).toFixed(2)} · Indicação R${" "}
              {Number(split.referral_fee).toFixed(2)}
            </Text>
          </Card>
        )}
        <View>
          <PrimaryButton label={busy ? "…" : "Enviar orçamento"} onPress={onSubmit} disabled={busy} />
          <PrimaryButton
            label="Chat (em breve)"
            variant="outline"
            onPress={() => Alert.alert("Em breve", "Chat em tempo real virá depois.")}
          />
        </View>
      </ScrollView>
    </Screen>
  );
}
