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
