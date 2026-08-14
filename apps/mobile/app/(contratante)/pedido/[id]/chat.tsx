import { useCallback, useState } from "react";
import { Linking, Pressable, Text, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import {
  getOrderForRequest,
  getPrestadorProfile,
  getServiceRequest,
  type ServiceRequest,
} from "@/lib/api";
import { useChat } from "@/lib/use-chat";
import { ChatBubble, ChatShell } from "@/components/chat-shell";
import { shortDisplayName } from "@/lib/names";
import { colors, fonts, spacing } from "@/lib/theme";

const QUICK = [
  "Qual horário você chega?",
  "Pode vir amanhã?",
  "Estou no local",
  "Ok, combinado",
];

/** A10 — Chat com o prestador (após pagamento; encerrado em DONE). */
export default function ContratanteChatScreen() {
  const { id, prestador: prestadorParam } = useLocalSearchParams<{
    id: string;
    prestador?: string;
  }>();
  const [threadPrestador, setThreadPrestador] = useState<string | undefined>(prestadorParam);
  const { messages, error, send } = useChat(id, threadPrestador);
  const [text, setText] = useState("");
  const [req, setReq] = useState<ServiceRequest | null>(null);
  const [paid, setPaid] = useState(false);
  const [done, setDone] = useState(false);
  const [providerName, setProviderName] = useState("Prestador");

  useFocusEffect(
    useCallback(() => {
      if (prestadorParam) setThreadPrestador(prestadorParam);
      getServiceRequest(id)
        .then((r) => {
          setReq(r);
          setDone(r.status === "DONE" || r.status === "CANCELED");
        })
        .catch(() => {});
      getOrderForRequest(id)
        .then(async (o) => {
          setPaid(o.payment_status === "PAID");
          const pid = prestadorParam || o.prestador_id;
          if (pid) {
            setThreadPrestador(pid);
            const profile = await getPrestadorProfile(pid).catch(() => null);
            if (profile) {
              setProviderName(
                shortDisplayName(profile.full_name || profile.email?.split("@")[0], "Prestador")
              );
            }
          }
        })
        .catch(() => setPaid(false));
    }, [id, prestadorParam])
  );

  const locked = !paid || done;
  const lockedHint = done
    ? "Este serviço foi finalizado. O chat foi encerrado."
    : "O chat é liberado após o pagamento do pedido.";

  const onSend = async (value?: string) => {
    if (locked) return;
    const t = (value ?? text).trim();
    if (!t) return;
    if (!value) setText("");
    const ok = await send(t);
    if (!ok && !value) setText(t);
  };

  const mapsUrl = req
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(req.address_text)}`
    : null;
  const title = req?.title || req?.category_name || "Pedido";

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
              {providerName}
            </Text>
            <Text style={{ fontFamily: fonts.body, fontSize: 12, color: colors.muted }}>
              {title}
              {done ? " · finalizado" : paid ? " · pago" : " · aguardando pagamento"}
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
                {done ? "Serviço finalizado" : "Endereço liberado"}
              </Text>
              <Text style={{ fontFamily: fonts.body, fontSize: 14, color: colors.cream }}>
                {req.address_text}
              </Text>
              {req.neighborhood ? (
                <Text style={{ fontFamily: fonts.body, fontSize: 12, color: colors.cream + "AA", marginTop: 2 }}>
                  {req.neighborhood}
                </Text>
              ) : null}
            </View>
            {mapsUrl && !done ? (
              <Pressable
                onPress={() => Linking.openURL(mapsUrl)}
                style={{
                  backgroundColor: colors.brand,
                  borderRadius: 9,
                  paddingHorizontal: 13,
                  paddingVertical: 9,
                }}
              >
                <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: colors.ink }}>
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
      onSend={() => onSend()}
      composerLocked={locked}
      lockedHint={lockedHint}
      listEmpty={
        <Text style={{ fontFamily: fonts.body, color: colors.muted, textAlign: "center" }}>
          {error ||
            (done
              ? "Serviço finalizado. O histórico permanece aqui."
              : paid
                ? "Nenhuma mensagem ainda. Combine horário e dúvidas por aqui."
                : "Pague o pedido para liberar o chat com o prestador.")}
        </Text>
      }
      listHeader={
        paid && !done ? (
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
        ) : null
      }
      listFooter={
        paid && !done ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
            {QUICK.map((q) => (
              <Pressable
                key={q}
                onPress={() => onSend(q)}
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
        ) : null
      }
      renderItem={({ item }) => <ChatBubble message={item} />}
    />
  );
}
