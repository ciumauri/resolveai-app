import { useEffect, useState } from "react";
import { Alert, Image, Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { acceptQuote, getPrestadorProfile, mediaUrl } from "@/lib/api";
import { Loader, Screen } from "@/components/ui";
import { initialsFromName, shortDisplayName } from "@/lib/names";
import { brl, colors, fonts, spacing } from "@/lib/theme";
import { useSafeBottomPad } from "@/lib/safe-area";

/** A6 — Perfil do prestador (hi-fi) */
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
  const footerPad = useSafeBottomPad(14);

  useEffect(() => {
    getPrestadorProfile(id)
      .then(setProfile)
      .catch((e) => Alert.alert("Erro", e.message));
  }, [id]);

  if (!profile) return <Loader />;

  const displayName = shortDisplayName(
    profile.full_name || profile.email?.split("@")[0],
    "Prestador"
  );
  const initials = initialsFromName(displayName);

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
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <Screen scroll padded={false} style={{ paddingBottom: 120 + footerPad }}>
        <View style={{ backgroundColor: colors.ink, paddingHorizontal: 22, paddingBottom: 28, paddingTop: 8 }}>
          <Pressable onPress={() => router.back()} style={{ marginBottom: 20 }}>
            <Text style={{ color: colors.cream, fontSize: 22 }}>←</Text>
          </Pressable>
          <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: 32,
                backgroundColor: colors.brand,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ fontFamily: fonts.displayBlack, fontSize: 22, color: colors.white }}>
                {initials}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text
                numberOfLines={1}
                style={{
                  fontFamily: fonts.displayBlack,
                  fontSize: 18,
                  color: colors.cream,
                  letterSpacing: -0.4,
                }}
              >
                {displayName}
              </Text>
              <Text style={{ fontFamily: fonts.body, color: colors.cream + "A6", marginTop: 4 }}>
                {profile.city_name || "Foz do Iguaçu"}
              </Text>
            </View>
          </View>
        </View>

        <View style={{ paddingHorizontal: 22, paddingTop: 18 }}>
          <View style={{ flexDirection: "row", gap: 9, marginBottom: spacing.md }}>
            <Stat
              value={profile.rating_count ? profile.rating.toFixed(1).replace(".", ",") : "—"}
              label={
                profile.rating_count ? `${profile.rating_count} avaliações` : "sem avaliações"
              }
            />
            <Stat value={String(profile.paid_jobs)} label="serviços" />
            <Stat
              value={profile.avg_response_hours ? `${profile.avg_response_hours}h` : "—"}
              label="resposta"
            />
          </View>

          {profile.verified !== false ? (
            <View
              style={{
                flexDirection: "row",
                gap: 8,
                alignItems: "center",
                backgroundColor: colors.forestBg,
                borderRadius: 12,
                paddingVertical: 12,
                paddingHorizontal: 14,
                marginBottom: spacing.md,
              }}
            >
              <Text style={{ color: colors.forest }}>✓</Text>
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: colors.forest }}>
                Documento e CPF verificados
              </Text>
            </View>
          ) : null}

          {profile.bio ? (
            <Text style={{ fontFamily: fonts.body, fontSize: 15, color: colors.ink, marginBottom: spacing.md, lineHeight: 22 }}>
              {profile.bio}
            </Text>
          ) : null}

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
            Trabalhos anteriores
          </Text>
          <View style={{ flexDirection: "row", gap: 8, marginBottom: spacing.lg }}>
            {[0, 1, 2].map((i) => {
              const uri = (profile.portfolio_urls || [])[i];
              return uri ? (
                <Image
                  key={uri}
                  source={{ uri: mediaUrl(uri) }}
                  style={{
                    flex: 1,
                    aspectRatio: 1,
                    borderRadius: 12,
                    backgroundColor: colors.borderStrong,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                />
              ) : (
                <View
                  key={`empty-${i}`}
                  style={{
                    flex: 1,
                    aspectRatio: 1,
                    borderRadius: 12,
                    backgroundColor: colors.borderStrong,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                />
              );
            })}
          </View>
        </View>
      </Screen>

      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: colors.cream,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          paddingHorizontal: 22,
          paddingTop: 14,
          paddingBottom: footerPad,
          flexDirection: "row",
          alignItems: "center",
          gap: 14,
        }}
      >
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: fonts.body, fontSize: 12, color: colors.muted }}>Orçamento</Text>
          <Text style={{ fontFamily: fonts.displayBlack, fontSize: 22, color: colors.ink }}>
            {amount ? brl(amount) : "—"}
          </Text>
        </View>
        <Pressable
          onPress={onPay}
          disabled={busy}
          style={{
            backgroundColor: colors.brand,
            borderRadius: 14,
            paddingVertical: 16,
            paddingHorizontal: 22,
            opacity: busy ? 0.6 : 1,
          }}
        >
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 15, color: colors.white }}>
            {busy ? "…" : "Aceitar e pagar"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.white,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 13,
        padding: 13,
      }}
    >
      <Text style={{ fontFamily: fonts.displayBlack, fontSize: 20, color: colors.ink }}>{value}</Text>
      <Text style={{ fontFamily: fonts.body, fontSize: 11, color: colors.muted, marginTop: 2 }}>
        {label}
      </Text>
    </View>
  );
}
