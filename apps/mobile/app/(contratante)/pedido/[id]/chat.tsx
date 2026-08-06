import { useCallback, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { getOrderForRequest, getServiceRequest } from "@/lib/api";
import { appendChat, loadChat, type ChatMessage } from "@/lib/chat";
import { colors, fonts, spacing } from "@/lib/theme";

/** A10 — Chat com o prestador (mensagens locais até Fase 4c). */
export default function ContratanteChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [title, setTitle] = useState("Chat");
  const [paid, setPaid] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadChat(id).then(setMessages);
      getServiceRequest(id)
        .then((r) => setTitle(r.title || r.category_name || "Prestador"))
        .catch(() => {});
      getOrderForRequest(id)
        .then((o) => setPaid(o.payment_status === "PAID"))
        .catch(() => setPaid(false));
    }, [id])
  );

  const send = async () => {
    const t = text.trim();
    if (!t) return;
    setText("");
    setMessages(await appendChat(id, { text: t, mine: true }));
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.cream }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View
        style={{
          paddingTop: spacing.lg,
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

      {paid ? (
        <View
          style={{
            backgroundColor: colors.ink,
            paddingHorizontal: 16,
            paddingVertical: 10,
          }}
        >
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
      ) : null}

      <FlatList
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ padding: spacing.lg, gap: 10, flexGrow: 1 }}
        ListEmptyComponent={
          <Text style={{ fontFamily: fonts.body, color: colors.muted, textAlign: "center" }}>
            Nenhuma mensagem ainda. Avise horários e dúvidas por aqui.
          </Text>
        }
        ListHeaderComponent={
          <View
            style={{
              backgroundColor: "#FFEDE4",
              borderWidth: 1,
              borderColor: colors.brand,
              borderRadius: 13,
              padding: 12,
              marginBottom: 12,
            }}
          >
            <Text style={{ fontFamily: fonts.body, fontSize: 13, color: "#C2400F", lineHeight: 18 }}>
              Pagamento fora da Resolveaí não tem garantia nem reembolso.
            </Text>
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
                borderRadius: item.mine ? 16 : 16,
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

      <View
        style={{
          flexDirection: "row",
          gap: 10,
          padding: 12,
          paddingBottom: 28,
          backgroundColor: colors.white,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          alignItems: "center",
        }}
      >
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Escreva uma mensagem"
          placeholderTextColor={colors.muted}
          style={{
            flex: 1,
            backgroundColor: colors.cream,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 13,
            paddingHorizontal: 15,
            paddingVertical: 13,
            fontFamily: fonts.body,
            fontSize: 15,
            color: colors.ink,
          }}
          onSubmitEditing={send}
        />
        <Pressable
          onPress={send}
          style={{
            width: 44,
            height: 44,
            borderRadius: 13,
            backgroundColor: colors.brand,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ color: colors.white, fontSize: 17, fontFamily: fonts.bodySemi }}>↑</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
