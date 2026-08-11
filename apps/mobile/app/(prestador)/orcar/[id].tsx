import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {
  createQuote,
  getServiceRequest,
  listQuotes,
  previewFee,
  updateQuote,
  type ServiceQuote,
  type ServiceRequest,
} from "@/lib/api";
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
  MoneyField,
  PrimaryButton,
  Screen,
  SplitLivePanel,
  StatusPill,
  Subtitle,
  Title,
} from "@/components/ui";
import { formatBrlInput, parseBrlInput } from "@/lib/money";
import { colors, fonts, urgencyLabel } from "@/lib/theme";

/** B4 — Enviar / editar orçamento pendente · split ao vivo */
export default function OrcarScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [req, setReq] = useState<ServiceRequest | null>(null);
  const [existingQuote, setExistingQuote] = useState<ServiceQuote | null>(null);
  const [lockedAccepted, setLockedAccepted] = useState(false);
  const [ready, setReady] = useState(false);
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

  const editing = !!existingQuote && existingQuote.status === "PENDING";
  const formLocked = blocked || lockedAccepted;

  useEffect(() => {
    let cancelled = false;
    Promise.all([getServiceRequest(id), listQuotes(id)])
      .then(([request, quotes]) => {
        if (cancelled) return;
        setReq(request);
        const mine = quotes[0] ?? null;
        if (mine?.status === "PENDING") {
          setExistingQuote(mine);
          setAmount(formatBrlInput(Number(mine.amount)));
          setMessage(mine.message || "");
          setLockedAccepted(false);
        } else if (mine?.status === "ACCEPTED") {
          setExistingQuote(mine);
          setAmount(formatBrlInput(Number(mine.amount)));
          setMessage(mine.message || "");
          setLockedAccepted(true);
        } else {
          setExistingQuote(null);
          setLockedAccepted(false);
        }
      })
      .catch((e) => {
        if (!cancelled) setAlert({ title: "Erro", message: e.message });
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    const n = parseBrlInput(amount);
    if (!Number.isFinite(n) || n <= 0) {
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
    if (lockedAccepted) {
      setAlert({
        title: "Orçamento aceito",
        message: "O cliente já aprovou este orçamento. Não é possível alterar.",
      });
      return;
    }
    if (blocked) {
      setAlert({
        title: "Cadastro em análise",
        message: "Você ainda não pode orçar até a verificação. Veja o status do cadastro.",
      });
      return;
    }
    const n = parseBrlInput(amount);
    if (!Number.isFinite(n) || n <= 0) {
      setAlert({ title: "Valor inválido", message: "Informe o valor do orçamento." });
      return;
    }
    setBusy(true);
    try {
      const body = { amount: n, message: message.trim() || undefined };
      if (editing && existingQuote) {
        await updateQuote(id, existingQuote.id, body);
        setAlert({ title: "Atualizado", message: "Orçamento atualizado e enviado ao contratante." });
      } else {
        const created = await createQuote(id, body);
        setExistingQuote(created);
        setAlert({ title: "Enviado", message: "Orçamento enviado ao contratante." });
      }
    } catch (e) {
      setAlert({
        title: "Erro",
        message: e instanceof Error ? e.message : "Falha ao salvar orçamento.",
      });
    } finally {
      setBusy(false);
    }
  };

  if (!ready || !req) return <Loader />;

  const gross = parseBrlInput(amount);
  const grossSafe = Number.isFinite(gross) && gross > 0 ? gross : 0;

  return (
    <Screen scroll>
      <BackHeader title={`Demanda #${id.replace(/-/g, "").slice(0, 4).toUpperCase()}`} />
      <Title>{req.title || req.category_name}</Title>
      <Subtitle>{req.city_name}</Subtitle>

      {blocked ? (
        <Card style={{ borderColor: colors.brand, borderWidth: 1.5, backgroundColor: "#FCF3D9" }}>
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

      {editing ? (
        <Card style={{ borderColor: colors.forest, borderWidth: 1.5, backgroundColor: colors.forestBg }}>
          <StatusPill label="Editando orçamento" tone="ok" />
          <Text style={{ fontFamily: fonts.body, color: colors.mutedDark, marginTop: 10, lineHeight: 20 }}>
            Você já enviou um orçamento pendente. Pode alterar valor e mensagem até o cliente aprovar —
            não é possível enviar outro.
          </Text>
        </Card>
      ) : null}

      {lockedAccepted ? (
        <Card style={{ borderColor: colors.ink, borderWidth: 1.5 }}>
          <StatusPill label="Aceito pelo cliente" tone="brand" />
          <Text style={{ fontFamily: fonts.body, color: colors.mutedDark, marginTop: 10, lineHeight: 20 }}>
            Este orçamento já foi aprovado. Acompanhe o pedido em Andamento; o chat libera após o
            pagamento.
          </Text>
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

      <Label>Valor ao cliente</Label>
      <MoneyField
        value={amount}
        onChangeValue={(masked) => setAmount(masked)}
        editable={!formLocked}
      />
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {[150, 180, 240, 320].map((v) => (
          <Chip
            key={v}
            label={formatBrlInput(v)}
            active={parseBrlInput(amount) === v}
            onPress={() => {
              if (!formLocked) setAmount(formatBrlInput(v));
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
        editable={!formLocked}
      />

      {split ? (
        <SplitLivePanel
          gross={grossSafe}
          provider={Number(split.provider_net)}
          platform={Number(split.platform_fee)}
          referral={Number(split.referral_fee)}
        />
      ) : null}

      <PrimaryButton
        label={busy ? "…" : blocked ? "Orçamento bloqueado" : lockedAccepted ? "Orçamento já aceito" : editing ? "Salvar alterações" : "Enviar orçamento"}
        onPress={onSubmit}
        disabled={busy || !grossSafe || formLocked}
      />

      <AlertPopup
        visible={!!alert}
        title={alert?.title ?? ""}
        message={alert?.message ?? ""}
        onClose={() => {
          const goHome = alert?.title === "Enviado" || alert?.title === "Atualizado";
          const toOnboarding = alert?.title === "Cadastro em análise";
          setAlert(null);
          if (goHome) router.replace("/(prestador)");
          if (toOnboarding) router.push("/onboarding/analise");
        }}
      />
    </Screen>
  );
}
