import { useEffect, useState } from "react";
import { Platform, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { createQuote, getServiceRequest, previewFee, type ServiceRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { isQuoteBlockedByVerification } from "@/lib/onboarding";
import { PhotoGallery } from "@/components/photos";
import {
  AlertPopup,
  BackHeader,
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
import { useUnreadForRequest } from "@/lib/unread";

/** B4 — Enviar orçamento · split ao vivo */
export default function OrcarScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const unread = useUnreadForRequest(id);
  const [req, setReq] = useState<ServiceRequest | null>(null);
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const blocked = isQuoteBlockedByVerification(user?.verification_status, user?.role);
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
    if (blocked) {
      setAlert({
        title: "Cadastro em análise",
        message: "Você ainda não pode orçar até a verificação. Veja o status do cadastro.",
      });
      return;
    }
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
      <BackHeader title={`Demanda #${id.replace(/-/g, "").slice(0, 4).toUpperCase()}`} />
      <Title>{req.title || req.category_name}</Title>
      <Subtitle>{req.city_name}</Subtitle>

      {blocked ? (
        <Card style={{ borderColor: colors.brand, borderWidth: 1.5, backgroundColor: "#FFEDE4" }}>
          <StatusPill label="Acesso limitado" tone="warn" />
          <Text style={{ fontFamily: fonts.body, color: colors.mutedDark, marginTop: 10, lineHeight: 20 }}>
            Seu cadastro ainda está em análise. Você pode ver demandas, mas não enviar orçamento.
          </Text>
          <PrimaryButton
            label="Ver status do cadastro"
            variant="outline"
            onPress={() => router.push("/onboarding/analise")}
          />
        </Card>
      ) : null}

      <Card>
        <StatusPill label={urgencyLabel(req.urgency)} tone="hot" />
        <Text style={{ fontFamily: fonts.body, color: colors.ink, marginTop: 10 }}>
          {req.description}
        </Text>
        <Text style={{ fontFamily: fonts.body, color: colors.muted, marginTop: 8 }}>
          {req.address_text}
          {req.neighborhood ? ` · ${req.neighborhood}` : ""}
        </Text>
        <PhotoGallery
          urls={(req.photos || []).filter((p) => p.kind === "REQUEST").map((p) => p.url)}
        />
      </Card>

      <Label>Valor ao cliente (R$)</Label>
      <Field
        placeholder="180"
        keyboardType={Platform.OS === "web" ? "default" : "decimal-pad"}
        inputMode="decimal"
        value={amount}
        onChangeText={(t) => setAmount(t.replace(/[^\d.,]/g, ""))}
        autoCorrect={false}
        editable={!blocked}
      />
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {["150", "180", "240", "320"].map((v) => (
          <Chip
            key={v}
            label={`R$ ${v}`}
            active={amount === v}
            onPress={() => {
              if (!blocked) setAmount(v);
            }}
          />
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
        editable={!blocked}
      />

      {split ? (
        <SplitLivePanel
          gross={gross}
          provider={Number(split.provider_net)}
          platform={Number(split.platform_fee)}
          referral={Number(split.referral_fee)}
        />
      ) : null}

      <PrimaryButton
        label={busy ? "…" : blocked ? "Orçamento bloqueado" : "Enviar orçamento"}
        onPress={onSubmit}
        disabled={busy || !gross || blocked}
      />
      <PrimaryButton
        label={unread ? `Chat com o cliente (${unread})` : "Chat com o cliente"}
        variant={unread ? "brand" : "outline"}
        onPress={() => router.push(`/(prestador)/job/${id}/chat`)}
      />

      <AlertPopup
        visible={!!alert}
        title={alert?.title ?? ""}
        message={alert?.message ?? ""}
        onClose={() => {
          const go = alert?.title === "Enviado";
          const toOnboarding = alert?.title === "Cadastro em análise";
          setAlert(null);
          if (go) router.replace("/(prestador)");
          if (toOnboarding) router.push("/onboarding/analise");
        }}
      />
    </Screen>
  );
}
