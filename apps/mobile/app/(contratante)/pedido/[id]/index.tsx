import { useCallback, useState } from "react";
import { Alert, Text, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { getServiceRequest, listQuotes, type ServiceRequest } from "@/lib/api";
import { PhotoGallery } from "@/components/photos";
import { BackHeader, Loader, PrimaryButton, Screen, StatusLabel } from "@/components/ui";
import { colors, fonts, spacing, urgencyLabel } from "@/lib/theme";

/** A4 — Pedido no ar (hi-fi) */
export default function PedidoPublicadoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [req, setReq] = useState<ServiceRequest | null>(null);
  const [quotesCount, setQuotesCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      Promise.all([getServiceRequest(id), listQuotes(id)])
        .then(([r, q]) => {
          setReq(r);
          setQuotesCount(q.length);
          if (r.status === "PAID" || r.status === "DONE") {
            router.replace(`/(contratante)/pedido/${id}/recibo`);
          }
        })
        .catch((e) => Alert.alert("Erro", e.message));
    }, [id])
  );

  if (!req) return <Loader />;

  const short = id.replace(/-/g, "").slice(0, 4).toUpperCase();
  const requestPhotos = (req.photos || []).filter((p) => p.kind === "REQUEST").map((p) => p.url);
  const notified = req.notified_count ?? 0;

  return (
    <Screen scroll>
      <BackHeader onBack={() => (router.canGoBack() ? router.back() : router.replace("/(contratante)/pedidos"))} />
      <View style={{ alignItems: "center", paddingVertical: spacing.lg, marginBottom: spacing.sm }}>
        <View
          style={{
            width: 88,
            height: 88,
            borderRadius: 44,
            backgroundColor: colors.ink,
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 16,
          }}
        >
          <Text style={{ fontSize: 36 }}>📣</Text>
        </View>
        <Text
          style={{
            fontFamily: fonts.displayBlack,
            fontSize: 32,
            letterSpacing: -1,
            color: colors.ink,
            marginBottom: 8,
          }}
        >
          Pedido no ar
        </Text>
        <Text
          style={{
            fontFamily: fonts.body,
            fontSize: 15,
            lineHeight: 22,
            color: colors.mutedDark,
            textAlign: "center",
            paddingHorizontal: 12,
          }}
        >
          Prestadores de {req.category_name || "sua categoria"} em {req.city_name || "Foz"} já foram
          avisados.
        </Text>
      </View>

      <View
        style={{
          backgroundColor: colors.white,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: 16,
          padding: 18,
          marginBottom: spacing.md,
        }}
      >
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text
            style={{
              fontFamily: fonts.bodySemi,
              fontSize: 11,
              letterSpacing: 1.2,
              textTransform: "uppercase",
              color: colors.muted,
            }}
          >
            Pedido #{short}
          </Text>
          <StatusLabel label="Aberto" tone="brand" />
        </View>
        <Text style={{ fontFamily: fonts.display, fontSize: 20, color: colors.ink, marginTop: 12 }}>
          {req.title || req.category_name}
        </Text>
        <Text style={{ fontFamily: fonts.body, color: colors.mutedDark, marginTop: 6, fontSize: 14 }}>
          {req.category_name} · {req.neighborhood || "—"} · {urgencyLabel(req.urgency).toLowerCase()}
        </Text>
        {requestPhotos.length > 0 ? <PhotoGallery urls={requestPhotos} /> : null}
      </View>

      <View
        style={{
          backgroundColor: colors.white,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: 16,
          padding: 18,
          marginBottom: spacing.lg,
          gap: 14,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.forest }} />
          <Text style={{ fontFamily: fonts.bodySemi, color: colors.ink, fontSize: 15 }}>
            {notified} prestadores notificados
          </Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <View
            style={{
              width: 10,
              height: 10,
              borderRadius: 5,
              backgroundColor: quotesCount > 0 ? colors.brand : colors.borderStrong,
            }}
          />
          <Text style={{ fontFamily: fonts.bodySemi, color: colors.ink, fontSize: 15, flex: 1 }}>
            {quotesCount} orçamentos recebidos
          </Text>
          {quotesCount > 0 ? (
            <Text
              onPress={() => router.push(`/(contratante)/pedido/${id}/orcamentos`)}
              style={{ fontFamily: fonts.bodySemi, color: colors.brandDark, fontSize: 14 }}
            >
              Ver
            </Text>
          ) : null}
        </View>
      </View>

      <PrimaryButton
        label="Ver orçamentos"
        variant="ink"
        onPress={() => router.push(`/(contratante)/pedido/${id}/orcamentos`)}
      />
    </Screen>
  );
}
