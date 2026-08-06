import { useCallback, useState } from "react";
import { Alert, Text, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { getServiceRequest, listQuotes, type ServiceRequest } from "@/lib/api";
import { PhotoGallery } from "@/components/photos";
import {
  Card,
  Loader,
  PrimaryButton,
  ProgressSteps,
  Screen,
  StatusPill,
  Subtitle,
  Title,
} from "@/components/ui";
import { colors, fonts, urgencyLabel } from "@/lib/theme";

/** A4 — Publicado · aguardando */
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
          if (["AWAITING_PAYMENT", "PAID", "DONE", "IN_PROGRESS"].includes(r.status)) {
            if (r.status === "PAID" || r.status === "DONE") {
              router.replace(`/(contratante)/pedido/${id}/recibo`);
            } else if (r.status === "IN_PROGRESS" || r.status === "AWAITING_PAYMENT") {
              // keep A4 or go andamento after pay
            }
          }
        })
        .catch((e) => Alert.alert("Erro", e.message));
    }, [id])
  );

  if (!req) return <Loader />;

  const short = id.replace(/-/g, "").slice(0, 4).toUpperCase();
  const requestPhotos = (req.photos || []).filter((p) => p.kind === "REQUEST").map((p) => p.url);

  return (
    <Screen scroll>
      <ProgressSteps step={3} total={3} />
      <Title>Pedido no ar</Title>
      <Subtitle>
        Prestadores de {req.category_name || "sua categoria"} em {req.city_name || "Foz"} já foram
        avisados.
      </Subtitle>

      <Card>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ fontFamily: fonts.bodySemi, color: colors.muted }}>Pedido #{short}</Text>
          <StatusPill label="Aberto" tone="ok" />
        </View>
        <Text style={{ fontFamily: fonts.display, fontSize: 18, color: colors.ink, marginTop: 10 }}>
          {req.title || req.category_name}
        </Text>
        <Text style={{ fontFamily: fonts.body, color: colors.mutedDark, marginTop: 6 }}>
          {req.category_name} · {req.neighborhood || "—"} · {urgencyLabel(req.urgency).toLowerCase()}
        </Text>
        <Text style={{ fontFamily: fonts.body, color: colors.ink, marginTop: 12 }}>{req.description}</Text>
        <PhotoGallery urls={requestPhotos} />
      </Card>

      <Card>
        <Text style={{ fontFamily: fonts.bodySemi, color: colors.forest }}>
          {req.notified_count ?? 0} prestadores notificados
        </Text>
        <Text style={{ fontFamily: fonts.body, color: colors.mutedDark, marginTop: 8 }}>
          {quotesCount} orçamentos recebidos
        </Text>
      </Card>

      <PrimaryButton
        label="Ver orçamentos"
        variant="ink"
        onPress={() => router.push(`/(contratante)/pedido/${id}/orcamentos`)}
      />
      <PrimaryButton
        label="Meus pedidos"
        variant="outline"
        onPress={() => router.push("/(contratante)/pedidos")}
      />
    </Screen>
  );
}
