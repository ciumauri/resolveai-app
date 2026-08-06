import { useEffect, useState } from "react";
import { Alert, Linking, Share, Text, View } from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/lib/auth";
import { getMyInvite, getPrestadorProfile } from "@/lib/api";
import { isQuoteBlockedByVerification } from "@/lib/onboarding";
import { Card, PrimaryButton, Screen, StatusPill, Subtitle, Title } from "@/components/ui";
import { colors, fonts, spacing } from "@/lib/theme";

/** B13 — Meu perfil · o que o cliente vê */
export default function PrestadorConta() {
  const { user, logout } = useAuth();
  const [invite, setInvite] = useState<{ code: string; message: string; whatsapp_url: string } | null>(
    null
  );
  const [stats, setStats] = useState<{ rating: number; rating_count: number; paid_jobs: number } | null>(
    null
  );
  const needsKyc = isQuoteBlockedByVerification(user?.verification_status, user?.role);

  useEffect(() => {
    getMyInvite()
      .then(setInvite)
      .catch(() => setInvite(null));
    if (user?.id) {
      getPrestadorProfile(user.id)
        .then((p) =>
          setStats({
            rating: p.rating,
            rating_count: p.rating_count || 0,
            paid_jobs: p.paid_jobs,
          })
        )
        .catch(() => setStats(null));
    }
  }, [user?.id]);

  const roleLabel = user?.role === "GERENTE" ? "Gerente · também presta" : "Prestador Resolveaí";
  const initials = (user?.full_name || user?.email || "?").slice(0, 2).toUpperCase();
  const kycLabel =
    user?.verification_status === "PENDING"
      ? "Em análise"
      : user?.verification_status === "REJECTED"
        ? "Reenvio necessário"
        : user?.verification_status === "UNVERIFIED"
          ? "Completar cadastro"
          : null;

  return (
    <Screen scroll>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.md }}>
        <Title style={{ marginBottom: 0 }}>Meu perfil</Title>
      </View>

      {needsKyc ? (
        <PrimaryButton
          label={kycLabel || "Continuar cadastro"}
          onPress={() =>
            router.push(
              user?.verification_status === "PENDING" || user?.verification_status === "REJECTED"
                ? "/onboarding/analise"
                : "/onboarding/documentos"
            )
          }
        />
      ) : null}

      <Card>
        <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 18,
              backgroundColor: colors.brand,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontFamily: fonts.display, fontSize: 22, color: colors.white }}>
              {initials}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text
              selectable
              numberOfLines={2}
              style={{ fontFamily: fonts.display, fontSize: 20, color: colors.ink }}
            >
              {user?.email}
            </Text>
            <Text style={{ fontFamily: fonts.body, color: colors.muted, marginTop: 4, fontSize: 13 }}>
              {roleLabel}
            </Text>
            <View style={{ marginTop: 6 }}>
              <StatusPill
                label={
                  !needsKyc
                    ? "Verificado"
                    : user?.verification_status === "PENDING"
                      ? "Em análise"
                      : user?.verification_status === "REJECTED"
                        ? "Reenvio necessário"
                        : "Cadastro incompleto"
                }
                tone={!needsKyc ? "ok" : "warn"}
              />
            </View>
          </View>
        </View>
      </Card>

      {stats ? (
        <View style={{ flexDirection: "row", gap: 9 }}>
          <Card style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.display, fontSize: 21 }}>{stats.rating.toFixed(1)}</Text>
            <Text style={{ fontFamily: fonts.body, fontSize: 11, color: colors.muted }}>
              {stats.rating_count} avaliações
            </Text>
          </Card>
          <Card style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.display, fontSize: 21 }}>{stats.paid_jobs}</Text>
            <Text style={{ fontFamily: fonts.body, fontSize: 11, color: colors.muted }}>serviços</Text>
          </Card>
          <Card style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.display, fontSize: 21 }}>—</Text>
            <Text style={{ fontFamily: fonts.body, fontSize: 11, color: colors.muted }}>resposta</Text>
          </Card>
        </View>
      ) : null}

      {invite ? (
        <Card hot>
          <Title style={{ fontSize: 18 }}>Indicar</Title>
          <Subtitle style={{ marginBottom: 8 }}>
            Código <Text style={{ fontFamily: fonts.display }}>{invite.code}</Text> — fatia de
            indicação nos serviços pagos do indicado.
          </Subtitle>
          <PrimaryButton
            label="Compartilhar"
            onPress={async () => {
              try {
                await Share.share({ message: invite.message });
              } catch {
                Alert.alert("Código", invite.code);
              }
            }}
          />
          <PrimaryButton
            label="WhatsApp"
            variant="forest"
            onPress={() => Linking.openURL(invite.whatsapp_url)}
          />
        </Card>
      ) : null}

      <PrimaryButton
        label="Completar documentos / PIX"
        variant="outline"
        onPress={() => router.push("/onboarding/documentos")}
      />

      <PrimaryButton
        label="Sair"
        variant="outline"
        onPress={async () => {
          await logout();
          router.replace("/");
        }}
      />
    </Screen>
  );
}
