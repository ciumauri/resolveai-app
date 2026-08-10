import { Platform } from "react-native";

/**
 * Push via Native Notify (mesmo padrão do Alvocoin).
 * subID = e-mail do usuário (login). Sem credenciais, no-op.
 */
const APP_ID = Number(process.env.EXPO_PUBLIC_NN_APP_ID || "0");
const APP_TOKEN = (process.env.EXPO_PUBLIC_NN_APP_TOKEN || "").trim();

export function pushConfigured() {
  return Platform.OS !== "web" && APP_ID > 0 && APP_TOKEN.length > 0;
}

/** Mostra a notificação também com o app aberto (padrão é silenciar). */
export function showPushInForeground() {
  if (Platform.OS === "web") return;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Notifications = require("expo-notifications");
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        // compatibilidade com versões anteriores do expo-notifications
        shouldShowAlert: true,
      }),
    });
  } catch (e) {
    console.warn("[push] setNotificationHandler falhou", e);
  }
}

export type PushPayload = { type?: string; requestId?: string; prestadorId?: string };

/** Native Notify entrega o pushData como objeto ou string JSON. */
export function parsePushData(raw: unknown): PushPayload {
  let value = raw;
  if (value && typeof value === "object" && "pushData" in (value as object)) {
    value = (value as { pushData: unknown }).pushData;
  }
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return {};
    }
  }
  if (!value || typeof value !== "object") return {};
  const { type, requestId, prestadorId } = value as Record<string, unknown>;
  return {
    type: typeof type === "string" ? type : undefined,
    requestId: typeof requestId === "string" ? requestId : undefined,
    prestadorId: typeof prestadorId === "string" ? prestadorId : undefined,
  };
}

/** Registra o device no Native Notify (pede permissão de notificação). */
export function registerDeviceForPush() {
  if (!pushConfigured()) return;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const registerNNPushToken = require("native-notify").default;
    registerNNPushToken(APP_ID, APP_TOKEN);
  } catch (e) {
    console.warn("[push] registerDeviceForPush falhou", e);
  }
}

/** Liga o e-mail da conta ao device (indie push). */
export function bindPushUser(email?: string | null) {
  if (!pushConfigured() || !email?.trim()) return;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { registerIndieID } = require("native-notify");
    registerIndieID(email.trim().toLowerCase(), APP_ID, APP_TOKEN);
  } catch (e) {
    console.warn("[push] bindPushUser falhou", e);
  }
}
