import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import {
  createOrderReview,
  getMyOrderReview,
  type ServiceReview,
} from "@/lib/api";
import { AlertPopup, Card, Field, PrimaryButton } from "@/components/ui";
import { colors, fonts, spacing } from "@/lib/theme";

/** Formulário de avaliação 1–5, uma vez por pedido/usuário. */
export function ReviewForm({
  orderId,
  title,
  subtitle,
}: {
  orderId: string;
  title: string;
  subtitle?: string;
}) {
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState("");
  const [mine, setMine] = useState<ServiceReview | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState<{ title: string; message: string } | null>(null);

  useEffect(() => {
    getMyOrderReview(orderId)
      .then((r) => setMine(r.review))
      .catch(() => setMine(null));
  }, [orderId]);

  const onSubmit = async () => {
    if (busy || mine) return;
    setBusy(true);
    try {
      const review = await createOrderReview(orderId, {
        rating: stars,
        comment: comment.trim() || undefined,
      });
      setMine(review);
      setAlert({ title: "Avaliação enviada", message: "Obrigado! Sua nota foi registrada." });
    } catch (e) {
      setAlert({
        title: "Não foi possível enviar",
        message: e instanceof Error ? e.message : "Tente de novo.",
      });
    } finally {
      setBusy(false);
    }
  };

  if (mine === undefined) {
    return (
      <Card>
        <Text style={{ fontFamily: fonts.body, color: colors.muted }}>Carregando avaliação…</Text>
      </Card>
    );
  }

  if (mine) {
    return (
      <Card>
        <Text style={{ fontFamily: fonts.bodySemi, marginBottom: 8 }}>Sua avaliação</Text>
        <Text style={{ fontSize: 22, color: colors.brand, letterSpacing: 2 }}>
          {"★".repeat(mine.rating)}
          <Text style={{ color: colors.border }}>{"★".repeat(5 - mine.rating)}</Text>
        </Text>
        {mine.comment ? (
          <Text style={{ fontFamily: fonts.body, color: colors.mutedDark, marginTop: 8 }}>
            “{mine.comment}”
          </Text>
        ) : null}
        <Text style={{ fontFamily: fonts.body, color: colors.muted, marginTop: 8, fontSize: 12 }}>
          Já registrada — não é possível enviar de novo neste pedido.
        </Text>
      </Card>
    );
  }

  return (
    <Card>
      <Text style={{ fontFamily: fonts.bodySemi, marginBottom: 4 }}>{title}</Text>
      {subtitle ? (
        <Text style={{ fontFamily: fonts.body, color: colors.muted, marginBottom: 8, fontSize: 13 }}>
          {subtitle}
        </Text>
      ) : null}
      <View style={{ flexDirection: "row", gap: 8, marginBottom: spacing.sm }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable key={n} onPress={() => setStars(n)} disabled={busy}>
            <Text style={{ fontSize: 28, color: n <= stars ? colors.brand : colors.border }}>★</Text>
          </Pressable>
        ))}
      </View>
      <Field
        placeholder="Comentário (opcional)"
        value={comment}
        onChangeText={setComment}
        multiline
        numberOfLines={3}
        scrollEnabled={false}
        style={{ minHeight: 72 }}
        editable={!busy}
      />
      <PrimaryButton
        label={busy ? "Enviando…" : "Enviar avaliação"}
        variant="ink"
        onPress={onSubmit}
        disabled={busy}
      />
      <AlertPopup
        visible={!!alert}
        title={alert?.title ?? ""}
        message={alert?.message ?? ""}
        onClose={() => setAlert(null)}
      />
    </Card>
  );
}
