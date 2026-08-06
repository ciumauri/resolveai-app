import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { getOrderForRequest, openOrderDispute } from "@/lib/api";
import {
  AlertPopup,
  Card,
  Field,
  Label,
  Screen,
  Subtitle,
  Title,
} from "@/components/ui";
import { brl, colors, fonts, spacing } from "@/lib/theme";

const REASONS = [
  "Serviço ficou incompleto",
  "Prestador não apareceu",
  "Cobrou valor por fora",
  "Danificou algo no imóvel",
];

/** A12 — Abrir chamado (disputa); trava o repasse. */
export default function AbrirChamadoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [reason, setReason] = useState(REASONS[0]);
  const [message, setMessage] = useState("");
  const [gross, setGross] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState<{ title: string; message: string } | null>(null);

  useEffect(() => {
    getOrderForRequest(id)
      .then((o) => {
        setOrderId(o.id);
        setGross(String(o.gross_amount));
      })
      .catch(() => {});
  }, [id]);

  const short = id.replace(/-/g, "").slice(0, 4).toUpperCase();

  const onSubmit = async () => {
    if (!orderId) {
      setAlert({ title: "Pedido", message: "Pedido pago não encontrado." });
      return;
    }
    setBusy(true);
    try {
      await openOrderDispute(orderId, {
        reason,
        client_message: message.trim() || undefined,
      });
      setAlert({
        title: "Chamado aberto",
        message:
          "O valor fica retido. A Resolveaí responde em até 24 h úteis. Nada é liberado ao prestador enquanto o chamado estiver aberto.",
      });
    } catch (e) {
      setAlert({
        title: "Não foi possível",
        message: e instanceof Error ? e.message : "Falha",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll>
      <Pressable onPress={() => router.back()} style={{ marginBottom: spacing.sm }}>
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 16, color: colors.ink }}>← Voltar</Text>
      </Pressable>
      <Title>Abrir chamado</Title>
      <Subtitle>Problema com o serviço — o escrow fica travado até a decisão.</Subtitle>

      <Card ink>
        <Text
          style={{
            fontFamily: fonts.bodySemi,
            fontSize: 11,
            letterSpacing: 1.2,
            textTransform: "uppercase",
            color: colors.brand,
            marginBottom: 8,
          }}
        >
          Pedido #{short}
          {gross ? ` · ${brl(gross)}` : ""}
        </Text>
        <Text style={{ fontFamily: fonts.body, color: colors.cream + "A6", lineHeight: 22 }}>
          O valor continua retido na Resolveaí. Nada é liberado ao prestador enquanto o chamado
          estiver aberto.
        </Text>
      </Card>

      <Label>O que aconteceu?</Label>
      <View style={{ gap: 8, marginBottom: spacing.md }}>
        {REASONS.map((r) => {
          const active = reason === r;
          return (
            <Pressable
              key={r}
              onPress={() => setReason(r)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 13,
                backgroundColor: colors.white,
                borderWidth: active ? 1.5 : 1,
                borderColor: active ? colors.ink : colors.border,
                borderRadius: 13,
                paddingVertical: 14,
                paddingHorizontal: 16,
              }}
            >
              <View
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: 10,
                  borderWidth: active ? 6 : 1.5,
                  borderColor: active ? colors.brand : "#A79E92",
                  backgroundColor: colors.white,
                }}
              />
              <Text
                style={{
                  fontFamily: active ? fonts.bodySemi : fonts.body,
                  fontSize: 15,
                  color: colors.ink,
                  flex: 1,
                }}
              >
                {r}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Label>Conte o que houve</Label>
      <Field
        multiline
        placeholder="Descreva o problema…"
        value={message}
        onChangeText={setMessage}
        style={{ minHeight: 90 }}
      />

      <Pressable
        onPress={onSubmit}
        disabled={busy}
        style={{
          backgroundColor: colors.error,
          borderRadius: 14,
          paddingVertical: 17,
          alignItems: "center",
          opacity: busy ? 0.6 : 1,
          marginTop: spacing.sm,
        }}
      >
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 16, color: colors.white }}>
          {busy ? "Abrindo…" : "Abrir chamado"}
        </Text>
      </Pressable>
      <Text
        style={{
          textAlign: "center",
          fontFamily: fonts.body,
          fontSize: 13,
          color: colors.muted,
          marginTop: spacing.sm,
        }}
      >
        A Resolveaí responde em até 24 h úteis.
      </Text>

      <AlertPopup
        visible={!!alert}
        title={alert?.title ?? ""}
        message={alert?.message ?? ""}
        onClose={() => {
          const wasOk = alert?.title === "Chamado aberto";
          setAlert(null);
          if (wasOk) router.replace(`/(contratante)/pedido/${id}/andamento`);
        }}
      />
    </Screen>
  );
}
