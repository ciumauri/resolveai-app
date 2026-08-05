import { useEffect, useState } from "react";
import { Alert, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { acceptQuote, getPrestadorProfile } from "@/lib/api";
import {
  Card,
  Loader,
  PrimaryButton,
  Screen,
  StatusPill,
  Subtitle,
  Title,
} from "@/components/ui";
import { brl, colors, fonts, spacing } from "@/lib/theme";

/** A6 — Perfil do prestador */
export default function PrestadorProfileScreen() {
  const { id, requestId, quoteId, orderId, amount } = useLocalSearchParams<{
    id: string;
    requestId?: string;
    quoteId?: string;
    orderId?: string;
    amount?: string;
  }>();
  const [profile, setProfile] = useState<Awaited<ReturnType<typeof getPrestadorProfile>> | null>(
    null
  );
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getPrestadorProfile(id)
      .then(setProfile)
      .catch((e) => Alert.alert("Erro", e.message));
  }, [id]);

  if (!profile) return <Loader />;

  const onPay = async () => {
    setBusy(true);
    try {
      let oid = orderId;
      if (!oid && requestId && quoteId) {
        const o = await acceptQuote(requestId, quoteId);
        oid = o.id;
      }
      if (!oid) throw new Error("Pedido não encontrado");
      router.push(`/(contratante)/checkout/${oid}`);
    } catch (e) {
      Alert.alert("Erro", e instanceof Error ? e.message : "Falha");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll>
      <Card ink>
        <Text style={{ fontFamily: fonts.displayBlack, fontSize: 36, color: colors.cream }}>
          {(profile.email || "?").slice(0, 2).toUpperCase()}
        </Text>
        <Text style={{ fontFamily: fonts.display, fontSize: 22, color: colors.cream, marginTop: 8 }}>
          {profile.email}
        </Text>
        <Text style={{ fontFamily: fonts.body, color: colors.cream + "A6", marginTop: 4 }}>
          {profile.city_name || "Foz do Iguaçu"}
        </Text>
      </Card>

      <View style={{ flexDirection: "row", gap: 8, marginBottom: spacing.md }}>
        <Card style={{ flex: 1, marginBottom: 0 }}>
          <Text style={{ fontFamily: fonts.display, fontSize: 20 }}>
            {profile.rating_count ? profile.rating.toFixed(1) : "—"}
          </Text>
          <Text style={{ fontFamily: fonts.body, color: colors.muted, fontSize: 12 }}>
            {profile.rating_count ? `${profile.rating_count} avaliações` : "sem avaliações"}
          </Text>
        </Card>
        <Card style={{ flex: 1, marginBottom: 0 }}>
          <Text style={{ fontFamily: fonts.display, fontSize: 20 }}>{profile.paid_jobs}</Text>
          <Text style={{ fontFamily: fonts.body, color: colors.muted, fontSize: 12 }}>serviços</Text>
        </Card>
        <Card style={{ flex: 1, marginBottom: 0 }}>
          <Text style={{ fontFamily: fonts.display, fontSize: 20 }}>{profile.avg_response_hours}h</Text>
          <Text style={{ fontFamily: fonts.body, color: colors.muted, fontSize: 12 }}>resposta</Text>
        </Card>
      </View>

      <StatusPill label="Documento e CPF verificados" tone="ok" />
      <Subtitle style={{ marginTop: spacing.md }}>
        Prestadores indicados entram só com código — confiança da rede Resolveaí.
      </Subtitle>

      {amount ? (
        <Card hot>
          <Text style={{ fontFamily: fonts.bodySemi, color: colors.muted }}>Orçamento</Text>
          <Text style={{ fontFamily: fonts.displayBlack, fontSize: 28, color: colors.ink }}>
            {brl(amount)}
          </Text>
        </Card>
      ) : null}

      <PrimaryButton
        label={busy ? "…" : "Aceitar e pagar"}
        onPress={onPay}
        disabled={busy}
      />
      <PrimaryButton label="Voltar" variant="outline" onPress={() => router.back()} />
    </Screen>
  );
}
