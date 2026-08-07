import { useCallback, useState } from "react";
import { Linking, Pressable, Text, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { getOrderForRequest, getServiceRequest, type ServiceRequest } from "@/lib/api";
import { appendChat, loadChat, type ChatMessage } from "@/lib/chat";
import { ChatShell } from "@/components/chat-shell";
import { colors, fonts, spacing } from "@/lib/theme";

const QUICK = ["Estou chegando", "Vou atrasar 15 min", "Cheguei"];

/** B12 — Chat com o cliente · a caminho */
export default function PrestadorChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [req, setReq] = useState<ServiceRequest | null>(null);
  const [paid, setPaid] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadChat(id).then(setMessages);
      getServiceRequest(id)
        .then(setReq)
        .catch(() => {});
      getOrderForRequest(id)
        .then((o) => setPaid(o.payment_status === "PAID"))
        .catch(() => setPaid(false));
    }, [id])
  );

  const send = async (value?: string) => {
    const t = (value ?? text).trim();
    if (!t) return;
    setText("");
    setMessages(await appendChat(id, { text: t, mine: true }));
  };

  const markOnTheWay = async () => {
    setMessages(
      await appendChat(id, {
        text: 'Você marcou "a caminho" — o cliente foi avisado.',
        mine: false,
        system: true,
      })
    );
  };

  const mapsUrl = req
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(req.address_text)}`
    : null;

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
            <Text style={{ fontFamily: fonts.display, fontSize: 17, color: colors.ink }}>
              Cliente
            </Text>
            <Text style={{ fontFamily: fonts.body, fontSize: 12, color: colors.muted }}>
              {req?.title || "Pedido"} · {paid ? "pago" : "aguardando"}
            </Text>
          </View>
        </View>
      }
      banner={
        paid && req ? (
          <View
            style={{
              backgroundColor: colors.ink,
              paddingHorizontal: 16,
              paddingVertical: 12,
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
            }}
          >
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontFamily: fonts.bodySemi,
                  fontSize: 11,
                  letterSpacing: 1,
                  textTransform: "uppercase",
                  color: colors.brand,
                  marginBottom: 2,
                }}
              >
                Endereço liberado
              </Text>
              <Text style={{ fontFamily: fonts.body, fontSize: 14, color: colors.cream }}>
                {req.address_text}
              </Text>
            </View>
            {mapsUrl ? (
              <Pressable
                onPress={() => Linking.openURL(mapsUrl)}
                style={{
                  backgroundColor: colors.brand,
                  borderRadius: 9,
                  paddingHorizontal: 13,
                  paddingVertical: 9,
                }}
              >
                <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: colors.white }}>
                  Abrir mapa
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : null
      }
      data={messages}
      keyExtractor={(m) => m.id}
      value={text}
      onChangeText={setText}
      onSend={() => send()}
      listEmpty={
        <Text style={{ fontFamily: fonts.body, color: colors.muted, textAlign: "center" }}>
          Avise o cliente sobre o deslocamento.
        </Text>
      }
      listFooter={
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
          <Pressable
            onPress={markOnTheWay}
            style={{
              backgroundColor: colors.white,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 20,
              paddingHorizontal: 14,
              paddingVertical: 9,
            }}
          >
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13 }}>A caminho</Text>
          </Pressable>
          {QUICK.map((q) => (
            <Pressable
              key={q}
              onPress={() => send(q)}
              style={{
                backgroundColor: colors.white,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 20,
                paddingHorizontal: 14,
                paddingVertical: 9,
              }}
            >
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13 }}>{q}</Text>
            </Pressable>
          ))}
        </View>
      }
      renderItem={({ item }) => {
        if (item.system) {
          return (
            <View
              style={{
                alignSelf: "center",
                backgroundColor: colors.forestBg,
                borderColor: colors.forest,
                borderWidth: 1,
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 10,
                maxWidth: "90%",
              }}
            >
              <Text
                style={{
                  fontFamily: fonts.bodySemi,
                  fontSize: 13,
                  color: colors.forest,
                  textAlign: "center",
                }}
              >
                {item.text}
              </Text>
            </View>
          );
        }
        return (
          <View
            style={{
              alignSelf: item.mine ? "flex-end" : "flex-start",
              maxWidth: "78%",
              backgroundColor: item.mine ? colors.ink : colors.white,
              borderWidth: item.mine ? 0 : 1,
              borderColor: colors.border,
              borderRadius: 16,
              borderBottomRightRadius: item.mine ? 5 : 16,
              borderBottomLeftRadius: item.mine ? 16 : 5,
              paddingHorizontal: 15,
              paddingVertical: 13,
            }}
          >
            <Text
              style={{
                fontFamily: fonts.body,
                fontSize: 15,
                lineHeight: 22,
                color: item.mine ? colors.cream : colors.ink,
              }}
            >
              {item.text}
            </Text>
          </View>
        );
      }}
    />
  );
}
