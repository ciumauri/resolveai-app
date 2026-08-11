import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { getOrderForRequest, getServiceRequest } from "@/lib/api";
import { useChat } from "@/lib/use-chat";
import { ChatBubble, ChatShell } from "@/components/chat-shell";
import { colors, fonts, spacing } from "@/lib/theme";

/** A10 — Chat com o prestador. */
export default function ContratanteChatScreen() {
  const { id, prestador: prestadorParam } = useLocalSearchParams<{
    id: string;
    prestador?: string;
  }>();
  const [threadPrestador, setThreadPrestador] = useState<string | undefined>(prestadorParam);
  const { messages, error, send } = useChat(id, threadPrestador);
  const [text, setText] = useState("");
  const [title, setTitle] = useState("Chat");
  const [paid, setPaid] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (prestadorParam) setThreadPrestador(prestadorParam);
      getServiceRequest(id)
        .then((r) => setTitle(r.title || r.category_name || "Prestador"))
        .catch(() => {});
      getOrderForRequest(id)
        .then((o) => {
          setPaid(o.payment_status === "PAID");
          if (!prestadorParam && o.prestador_id) setThreadPrestador(o.prestador_id);
        })
        .catch(() => setPaid(false));
    }, [id, prestadorParam])
  );

  const onSend = async () => {
    const t = text.trim();
    if (!t) return;
    setText("");
    const ok = await send(t);
    if (!ok) setText(t);
  };

  return (
    <ChatShell
      header={
        <View
          style={{
            paddingTop: 12,
            paddingHorizontal: spacing.lg,
            paddingBottom: 12,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
            backgroundColor: colors.white,
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
          }}
        >
          <Pressable onPress={() => router.back()}>
            <Text style={{ fontSize: 20, color: colors.ink }}>←</Text>
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.display, fontSize: 17, color: colors.ink }}>{title}</Text>
            <Text style={{ fontFamily: fonts.body, fontSize: 12, color: colors.muted }}>
              Combine tudo por aqui
            </Text>
          </View>
        </View>
      }
      banner={
        paid ? (
          <View style={{ backgroundColor: colors.ink, paddingHorizontal: 16, paddingVertical: 10 }}>
            <Text
              style={{
                fontFamily: fonts.bodySemi,
                fontSize: 11,
                letterSpacing: 1,
                textTransform: "uppercase",
                color: colors.brand,
              }}
            >
              Pedido pago
            </Text>
            <Text style={{ fontFamily: fonts.body, fontSize: 13, color: colors.cream + "CC" }}>
              Endereço liberado após o pagamento.
            </Text>
          </View>
        ) : null
      }
      data={messages}
      keyExtractor={(m) => m.id}
      value={text}
      onChangeText={setText}
      onSend={onSend}
      composerLocked={!paid}
      lockedHint="O chat é liberado após o pagamento do pedido."
      listEmpty={
        <Text style={{ fontFamily: fonts.body, color: colors.muted, textAlign: "center" }}>
          {error ||
            (paid
              ? "Nenhuma mensagem ainda. Avise horários e dúvidas por aqui."
              : "Pague o pedido para liberar o chat com o prestador.")}
        </Text>
      }
      listHeader={
        <View
          style={{
            backgroundColor: "#FCF3D9",
            borderWidth: 1,
            borderColor: colors.brand,
            borderRadius: 13,
            padding: 12,
            marginBottom: 12,
          }}
        >
          <Text style={{ fontFamily: fonts.body, fontSize: 13, color: "#D4A004", lineHeight: 18 }}>
            Pagamento fora da Resolveaí não tem garantia nem reembolso.
          </Text>
        </View>
      }
      renderItem={({ item }) => <ChatBubble message={item} />}
    />
  );
}
