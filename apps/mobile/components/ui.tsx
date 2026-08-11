import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, fonts, radius, spacing } from "@/lib/theme";
import { useSafeBottomPad } from "@/lib/safe-area";
import { formatBrlInput, parseBrlInput } from "@/lib/money";

export function Screen({
  children,
  style,
  scroll,
  padded = true,
  ink,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  scroll?: boolean;
  padded?: boolean;
  ink?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const bottomPad = useSafeBottomPad(padded ? 40 : 24);
  const bg = ink ? colors.ink : colors.cream;
  /** Padding do conteúdo — sem `flex:1` (isso trava o scroll no nativo). */
  const contentPad: ViewStyle = {
    paddingTop: insets.top + (padded ? spacing.md : 0),
    paddingBottom: bottomPad,
    paddingHorizontal: padded ? spacing.lg : 0,
  };

  if (scroll) {
    const body = (
      <ScrollView
        style={{ flex: 1, backgroundColor: bg }}
        contentContainerStyle={[contentPad, { flexGrow: 1 }, style]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets={Platform.OS !== "web"}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        bounces
      >
        {children}
      </ScrollView>
    );

    if (Platform.OS === "web") return body;

    return (
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: bg }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        enabled
      >
        {body}
      </KeyboardAvoidingView>
    );
  }

  return <View style={[{ flex: 1, backgroundColor: bg }, contentPad, style]}>{children}</View>;
}

export function Title({
  children,
  style,
  light,
}: {
  children: React.ReactNode;
  style?: TextStyle;
  light?: boolean;
}) {
  return (
    <Text style={[styles.title, light && { color: colors.cream }, style]}>{children}</Text>
  );
}

export function Subtitle({
  children,
  style,
  light,
}: {
  children: React.ReactNode;
  style?: TextStyle;
  light?: boolean;
}) {
  return (
    <Text style={[styles.subtitle, light && { color: colors.cream + "A6" }, style]}>
      {children}
    </Text>
  );
}

export function Label({ children }: { children: React.ReactNode }) {
  return <Text style={styles.label}>{children}</Text>;
}

/** Cabeçalho com seta de voltar dentro do conteúdo (design não usa header nativo). */
export function BackHeader({
  title,
  overline,
  onBack,
  light,
  right,
  style,
}: {
  title?: string;
  overline?: string;
  onBack?: () => void;
  light?: boolean;
  right?: React.ReactNode;
  style?: ViewStyle;
}) {
  const color = light ? colors.cream : colors.ink;
  const goBack = onBack ?? (() => (router.canGoBack() ? router.back() : router.replace("/")));
  return (
    <View
      style={[
        { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: spacing.md },
        style,
      ]}
    >
      <Pressable onPress={goBack} hitSlop={12} accessibilityLabel="Voltar">
        <Text style={{ fontSize: 22, color }}>←</Text>
      </Pressable>
      {title || overline ? (
        <View style={{ flex: 1 }}>
          {overline ? (
            <Text
              style={{
                fontFamily: fonts.bodySemi,
                fontSize: 11,
                letterSpacing: 1.2,
                textTransform: "uppercase",
                color: colors.muted,
              }}
            >
              {overline}
            </Text>
          ) : null}
          {title ? (
            <Text style={{ fontFamily: fonts.display, fontSize: 19, color }}>{title}</Text>
          ) : null}
        </View>
      ) : (
        <View style={{ flex: 1 }} />
      )}
      {right ?? null}
    </View>
  );
}

export function BrandMark({ light }: { light?: boolean }) {
  return (
    <View style={styles.brandRow}>
      <View style={styles.brandBadge}>
        <Text style={styles.brandBadgeText}>R</Text>
      </View>
      <Text style={[styles.brandName, light && { color: colors.cream }]}>Resolveaí</Text>
    </View>
  );
}

export function Card({
  children,
  style,
  hot,
  ink,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  hot?: boolean;
  ink?: boolean;
}) {
  return (
    <View
      style={[
        styles.card,
        hot && { borderColor: colors.ink, borderWidth: 2 },
        ink && { backgroundColor: colors.ink, borderColor: colors.ink },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Field(props: TextInputProps) {
  const multiline = Boolean(props.multiline);
  return (
    <TextInput
      placeholderTextColor={colors.muted}
      textAlignVertical={multiline ? "top" : "center"}
      {...props}
      style={[styles.input, multiline && styles.inputMultiline, props.style]}
    />
  );
}

/** Campo de senha com botão para mostrar/ocultar. */
export function PasswordField({ style, ...props }: Omit<TextInputProps, "secureTextEntry">) {
  const [visible, setVisible] = useState(false);
  return (
    <View style={{ position: "relative" }}>
      <Field
        {...props}
        secureTextEntry={!visible}
        autoCapitalize={props.autoCapitalize ?? "none"}
        autoCorrect={false}
        textContentType={props.textContentType ?? "password"}
        style={[{ paddingRight: 48 }, style]}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={visible ? "Ocultar senha" : "Mostrar senha"}
        hitSlop={8}
        onPress={() => setVisible((v) => !v)}
        style={{
          position: "absolute",
          right: 12,
          top: 14,
          padding: 2,
        }}
      >
        <Ionicons
          name={visible ? "eye-off-outline" : "eye-outline"}
          size={22}
          color={colors.muted}
        />
      </Pressable>
    </View>
  );
}

/** Input de valor no padrão brasileiro: R$ 1.234,56 */
export function MoneyField({
  value,
  onChangeValue,
  style,
  ...props
}: Omit<TextInputProps, "value" | "onChangeText" | "keyboardType"> & {
  value: string;
  onChangeValue: (masked: string, amount: number) => void;
}) {
  return (
    <Field
      {...props}
      value={value}
      placeholder={props.placeholder ?? "R$ 0,00"}
      keyboardType="number-pad"
      inputMode="numeric"
      autoCorrect={false}
      onChangeText={(t) => {
        const masked = formatBrlInput(t);
        onChangeValue(masked, parseBrlInput(masked));
      }}
      style={[{ fontVariant: ["tabular-nums"] }, style]}
    />
  );
}

export function PrimaryButton({
  label,
  onPress,
  disabled,
  variant = "brand",
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: "brand" | "ink" | "forest" | "outline" | "ghost";
}) {
  const bg =
    variant === "ink"
      ? colors.ink
      : variant === "forest"
        ? colors.forest
        : variant === "outline" || variant === "ghost"
          ? "transparent"
          : colors.brand;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        {
          backgroundColor: bg,
          borderWidth: variant === "outline" ? 1.5 : 0,
          borderColor: colors.ink,
          opacity: disabled ? 0.45 : pressed ? 0.88 : 1,
        },
      ]}
    >
      <Text
        style={[
          styles.btnText,
          {
            color:
              variant === "outline" || variant === "ghost"
                ? colors.ink
                : variant === "brand"
                  ? colors.ink
                  : colors.white,
          },
          variant === "ghost" && { color: colors.cream + "CC", fontFamily: fonts.bodySemi },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function Loader() {
  return (
    <View style={styles.loader}>
      <ActivityIndicator color={colors.brand} size="large" />
    </View>
  );
}

export function Chip({
  label,
  active,
  onPress,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, active && { backgroundColor: colors.ink, borderColor: colors.ink }]}
    >
      <Text style={[styles.chipText, active && { color: colors.cream }]}>{label}</Text>
    </Pressable>
  );
}

export function StatusPill({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "ok" | "warn" | "hot" | "neutral" | "brand";
}) {
  const map = {
    ok: { bg: colors.forestBg, fg: colors.forest },
    warn: { bg: colors.errorBg, fg: colors.error },
    hot: { bg: colors.brand + "22", fg: colors.brandDark },
    brand: { bg: colors.brand, fg: colors.ink },
    neutral: { bg: colors.sand, fg: colors.mutedDark },
  }[tone];
  return (
    <View style={[styles.pill, { backgroundColor: map.bg }]}>
      <Text style={[styles.pillText, { color: map.fg }]}>{label}</Text>
    </View>
  );
}

/** Contador de mensagens não lidas. Não renderiza nada quando está zerado. */
export function UnreadBadge({ count, style }: { count: number; style?: ViewStyle }) {
  if (!count) return null;
  return (
    <View
      style={[
        {
          minWidth: 18,
          height: 18,
          borderRadius: 9,
          paddingHorizontal: 5,
          backgroundColor: colors.brand,
          alignItems: "center",
          justifyContent: "center",
        },
        style,
      ]}
    >
      <Text style={{ fontFamily: fonts.bodySemi, fontSize: 11, color: colors.ink }}>
        {count > 9 ? "9+" : count}
      </Text>
    </View>
  );
}

export function ProgressSteps({ step, total }: { step: number; total: number }) {
  return (
    <View style={styles.progressRow}>
      {Array.from({ length: total }).map((_, i) => (
        <View
          key={i}
          style={[
            styles.progressBar,
            { backgroundColor: i < step ? colors.brand : colors.border },
          ]}
        />
      ))}
    </View>
  );
}

export function UrgencySegment({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const opts = [
    { id: "TODAY", label: "Hoje" },
    { id: "THIS_WEEK", label: "Esta semana" },
    { id: "FLEX", label: "Sem pressa" },
  ];
  return (
    <View style={styles.segment}>
      {opts.map((o) => {
        const active = value === o.id;
        return (
          <Pressable
            key={o.id}
            onPress={() => onChange(o.id)}
            style={[styles.segmentItem, active && styles.segmentActive]}
          >
            <Text style={[styles.segmentText, active && { color: colors.white }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function EmptyState({ title, body }: { title: string; body?: string }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>{title}</Text>
      {body ? <Text style={styles.emptyBody}>{body}</Text> : null}
    </View>
  );
}

export function ErrorBanner({ message }: { message: string | null | undefined }) {
  if (!message) return null;
  return (
    <View style={styles.errorBanner} accessibilityRole="alert">
      <Text style={styles.errorBannerText}>{message}</Text>
    </View>
  );
}

/** Popup de alerta — funciona no web e no nativo (Alert.alert não aparece no browser). */
export function AlertPopup({
  visible,
  title,
  message,
  confirmLabel = "OK",
  onClose,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onClose: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.alertOverlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Fechar" />
        <View style={styles.alertCard} accessibilityRole="alert">
          <Text style={styles.alertTitle}>{title}</Text>
          <Text style={styles.alertMessage}>{message}</Text>
          <Pressable
            onPress={onClose}
            style={({ pressed }) => [styles.alertBtn, pressed && { opacity: 0.9 }]}
          >
            <Text style={styles.alertBtnText}>{confirmLabel}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

export function SplitBar({
  providerPct = 80,
  referralPct = 10,
  platformPct = 10,
}: {
  providerPct?: number;
  referralPct?: number;
  platformPct?: number;
}) {
  return (
    <View>
      <View style={styles.splitBar}>
        <View style={{ flex: providerPct, backgroundColor: colors.forest }} />
        <View style={{ flex: referralPct, backgroundColor: colors.brand }} />
        <View style={{ flex: platformPct, backgroundColor: colors.ink }} />
      </View>
      <View style={styles.splitLegend}>
        <Text style={styles.splitLegendText}>Prestador {providerPct}%</Text>
        <Text style={styles.splitLegendText}>Indicador {referralPct}%</Text>
        <Text style={styles.splitLegendText}>Resolveaí {platformPct}%</Text>
      </View>
    </View>
  );
}

export function SplitLivePanel({
  gross,
  provider,
  platform,
  referral,
}: {
  gross: number;
  provider: number;
  platform: number;
  referral: number;
}) {
  return (
    <Card ink style={{ marginTop: spacing.md }}>
      <Text style={styles.splitLiveLabel}>Você recebe</Text>
      <Text style={styles.splitLiveValue}>
        {provider.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
      </Text>
      <Text style={styles.splitLiveLine}>
        Taxa Resolveaí 10% ·{" "}
        {platform.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
      </Text>
      <Text style={styles.splitLiveLine}>
        Indicação 10% ·{" "}
        {referral.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
      </Text>
      <Text style={[styles.splitLiveLine, { marginTop: 6 }]}>
        Preço ao cliente{" "}
        {gross.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: spacing.md },
  brandBadge: {
    width: 36,
    height: 36,
    borderRadius: 9,
    backgroundColor: colors.brand,
    alignItems: "center",
    justifyContent: "center",
  },
  brandBadgeText: {
    fontFamily: fonts.displayBlack,
    color: colors.ink,
    fontSize: 18,
  },
  brandName: {
    fontFamily: fonts.displayBlack,
    fontSize: 28,
    color: colors.ink,
    letterSpacing: -0.6,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 26,
    color: colors.ink,
    letterSpacing: -0.5,
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.mutedDark,
    marginBottom: spacing.lg,
    lineHeight: 22,
  },
  label: {
    fontFamily: fonts.bodySemi,
    fontSize: 11,
    letterSpacing: 0.12 * 11,
    textTransform: "uppercase",
    color: colors.muted,
    marginBottom: 6,
  },
  card: {
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  input: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    marginBottom: spacing.md,
    backgroundColor: colors.white,
    color: colors.ink,
    fontSize: 16,
    lineHeight: 22,
    fontFamily: fonts.body,
  },
  inputMultiline: {
    minHeight: 120,
    paddingTop: 14,
    paddingBottom: 14,
  },
  btn: {
    borderRadius: radius.xl,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: spacing.sm,
  },
  btnText: {
    fontSize: 16,
    fontFamily: fonts.bodySemi,
  },
  loader: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.cream,
  },
  chip: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
    backgroundColor: colors.white,
  },
  chipText: {
    color: colors.ink,
    fontFamily: fonts.bodySemi,
    fontSize: 13,
  },
  pill: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  pillText: {
    fontFamily: fonts.bodySemi,
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  progressRow: { flexDirection: "row", gap: 6, marginBottom: spacing.md },
  progressBar: { flex: 1, height: 4, borderRadius: 2 },
  segment: {
    flexDirection: "row",
    backgroundColor: colors.sand,
    borderRadius: radius.md,
    padding: 4,
    marginBottom: spacing.md,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: radius.sm,
  },
  segmentActive: { backgroundColor: colors.ink },
  segmentText: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    color: colors.mutedDark,
  },
  empty: {
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.md,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: colors.border,
    borderStyle: "dashed",
    borderRadius: radius.lg,
  },
  emptyTitle: {
    fontFamily: fonts.bodySemi,
    fontSize: 16,
    color: colors.ink,
    marginBottom: 6,
  },
  emptyBody: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.muted,
    textAlign: "center",
    lineHeight: 20,
  },
  errorBanner: {
    backgroundColor: colors.errorBg,
    borderWidth: 1.5,
    borderColor: colors.error,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    marginBottom: spacing.md,
  },
  errorBannerText: {
    fontFamily: fonts.bodySemi,
    fontSize: 14,
    color: colors.error,
    lineHeight: 20,
  },
  alertOverlay: {
    flex: 1,
    backgroundColor: "rgba(22, 19, 15, 0.55)",
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.lg,
  },
  alertCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    padding: spacing.lg,
    gap: spacing.sm,
    zIndex: 1,
  },
  alertTitle: {
    fontFamily: fonts.display,
    fontSize: 20,
    color: colors.ink,
  },
  alertMessage: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.mutedDark,
    lineHeight: 22,
    marginBottom: spacing.sm,
  },
  alertBtn: {
    alignSelf: "stretch",
    backgroundColor: colors.brand,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: "center",
  },
  alertBtnText: {
    fontFamily: fonts.bodySemi,
    fontSize: 15,
    color: colors.ink,
  },
  splitBar: {
    flexDirection: "row",
    height: 10,
    borderRadius: 5,
    overflow: "hidden",
    marginBottom: 8,
  },
  splitLegend: { flexDirection: "row", justifyContent: "space-between" },
  splitLegendText: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.muted,
  },
  splitLiveLabel: {
    fontFamily: fonts.bodySemi,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: colors.cream + "99",
    marginBottom: 4,
  },
  splitLiveValue: {
    fontFamily: fonts.displayBlack,
    fontSize: 28,
    color: colors.cream,
    marginBottom: 8,
  },
  splitLiveLine: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.cream + "A6",
  },
});
