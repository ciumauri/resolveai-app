import { useEffect, useState, type ReactNode } from "react";
import {
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
  type ListRenderItem,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, fonts, spacing } from "@/lib/theme";
import { useSafeBottomPad } from "@/lib/safe-area";
import { timeLabel } from "@/lib/datetime";
import type { ChatMessage } from "@/lib/api";

/** Bolha + horário e recibo de leitura, como no A10/B12. */
export function ChatBubble({ message }: { message: ChatMessage }) {
  const mine = message.mine;
  const time = timeLabel(message.created_at);
  return (
    <View style={{ alignSelf: mine ? "flex-end" : "flex-start", maxWidth: "78%" }}>
      <View
        style={{
          backgroundColor: mine ? colors.ink : colors.white,
          borderWidth: mine ? 0 : 1,
          borderColor: colors.border,
          borderRadius: 16,
          borderBottomRightRadius: mine ? 5 : 16,
          borderBottomLeftRadius: mine ? 16 : 5,
          paddingHorizontal: 15,
          paddingVertical: 13,
        }}
      >
        <Text
          style={{
            fontFamily: fonts.body,
            fontSize: 15,
            lineHeight: 22,
            color: mine ? colors.cream : colors.ink,
          }}
        >
          {message.body}
        </Text>
      </View>
      {time ? (
        <Text
          style={{
            fontFamily: fonts.body,
            fontSize: 11,
            color: colors.muted,
            marginTop: 4,
            alignSelf: mine ? "flex-end" : "flex-start",
            paddingHorizontal: 4,
          }}
        >
          {mine && message.read_at ? `${time} · lida` : time}
        </Text>
      ) : null}
    </View>
  );
}

/**
 * Layout de chat estilo WhatsApp: lista flexível + composer colado acima do teclado.
 */
export function ChatShell({
  header,
  banner,
  data,
  keyExtractor,
  renderItem,
  listHeader,
  listFooter,
  listEmpty,
  value,
  onChangeText,
  onSend,
  placeholder = "Mensagem",
  composerLocked = false,
  lockedHint,
}: {
  header: ReactNode;
  banner?: ReactNode;
  data: unknown[];
  keyExtractor: (item: any, index: number) => string;
  renderItem: ListRenderItem<any>;
  listHeader?: ReactNode;
  listFooter?: ReactNode;
  listEmpty?: ReactNode;
  value: string;
  onChangeText: (t: string) => void;
  onSend: () => void;
  placeholder?: string;
  composerLocked?: boolean;
  lockedHint?: string;
}) {
  const insets = useSafeAreaInsets();
  const safeBottom = useSafeBottomPad(8);
  const [kbOpen, setKbOpen] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow",
      () => setKbOpen(true)
    );
    const hide = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide",
      () => setKbOpen(false)
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const bottomPad = kbOpen ? 8 : safeBottom;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.cream }}
      behavior="padding"
      keyboardVerticalOffset={0}
    >
      <View style={{ paddingTop: insets.top, backgroundColor: colors.white }}>{header}</View>
      {banner}
      <FlatList
        data={data}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        style={{ flex: 1 }}
        contentContainerStyle={{
          padding: spacing.lg,
          gap: 10,
          flexGrow: 1,
          paddingBottom: 12,
        }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        ListHeaderComponent={listHeader ?? null}
        ListFooterComponent={listFooter ?? null}
        ListEmptyComponent={listEmpty ?? null}
      />
      {composerLocked ? (
        <View
          style={{
            paddingHorizontal: 16,
            paddingTop: 12,
            paddingBottom: bottomPad,
            backgroundColor: colors.white,
            borderTopWidth: 1,
            borderTopColor: colors.border,
          }}
        >
          <Text style={{ fontFamily: fonts.body, fontSize: 14, color: colors.mutedDark, textAlign: "center" }}>
            {lockedHint || "O chat é liberado após o pagamento do pedido."}
          </Text>
        </View>
      ) : (
      <View
        style={{
          flexDirection: "row",
          gap: 10,
          paddingHorizontal: 12,
          paddingTop: 10,
          paddingBottom: bottomPad,
          backgroundColor: colors.white,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          alignItems: "flex-end",
        }}
      >
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          multiline
          style={{
            flex: 1,
            maxHeight: 120,
            backgroundColor: colors.cream,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 20,
            paddingHorizontal: 16,
            paddingVertical: Platform.OS === "ios" ? 12 : 10,
            fontFamily: fonts.body,
            fontSize: 15,
            color: colors.ink,
          }}
        />
        <Pressable
          onPress={onSend}
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: colors.brand,
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 2,
          }}
        >
          <Text style={{ color: colors.ink, fontSize: 17, fontFamily: fonts.bodySemi }}>↑</Text>
        </Pressable>
      </View>
      )}
    </KeyboardAvoidingView>
  );
}
