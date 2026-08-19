import { Platform } from "react-native";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";
import { registerPushDevice, unregisterPushDevice } from "./api";

const DEVICE_KEY = "resolveai_device_id";

let lastExpoToken: string | null = null;

function projectId(): string | undefined {
  return (
    Constants.expoConfig?.extra?.eas?.projectId ||
    (Constants as { easConfig?: { projectId?: string } }).easConfig?.projectId
  );
}

export function pushConfigured() {
  return Platform.OS !== "web";
}

/** Mostra a notificação também com o app aberto (padrão é silenciar). */
export function showPushInForeground() {
  if (Platform.OS === "web") return;
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowAlert: true,
      }),
    });
  } catch (e) {
    console.warn("[push] setNotificationHandler falhou", e);
  }
}

export type PushPayload = {
  type?: string;
  requestId?: string;
  prestadorId?: string;
  quoteId?: string;
};

/** Expo entrega `data`; Native Notify legado vinha em `pushData`. */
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
  const { type, requestId, prestadorId, quoteId } = value as Record<string, unknown>;
  return {
    type: typeof type === "string" ? type : undefined,
    requestId: typeof requestId === "string" ? requestId : undefined,
    prestadorId: typeof prestadorId === "string" ? prestadorId : undefined,
    quoteId: typeof quoteId === "string" ? quoteId : undefined,
  };
}

async function stableDeviceId(): Promise<string> {
  const existing = await SecureStore.getItemAsync(DEVICE_KEY);
  if (existing) return existing;
  const id = `${Platform.OS}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  await SecureStore.setItemAsync(DEVICE_KEY, id);
  return id;
}

async function ensureAndroidChannel() {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync("default", {
    name: "Resolveaí",
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#F2B705",
  });
}

async function obtainExpoToken(): Promise<string | null> {
  if (!pushConfigured()) return null;
  if (!Device.isDevice) {
    console.warn(
      "[push] Push remoto exige dispositivo físico (não funciona no emulador nem no Expo Go Android)."
    );
    return null;
  }

  await ensureAndroidChannel();

  const current = await Notifications.getPermissionsAsync();
  let status = current.status;
  if (status !== "granted") {
    const asked = await Notifications.requestPermissionsAsync();
    status = asked.status;
  }
  if (status !== "granted") {
    console.warn("[push] Permissão de notificação negada");
    return null;
  }

  const id = projectId();
  if (!id) {
    console.warn("[push] projectId do Expo ausente em app.json extra.eas.projectId");
    return null;
  }

  try {
    const token = (await Notifications.getExpoPushTokenAsync({ projectId: id })).data;
    lastExpoToken = token;
    console.log("[push] Expo token ok", token.slice(0, 28) + "…");
    return token;
  } catch (e) {
    console.warn(
      "[push] getExpoPushTokenAsync falhou — no Android precisa de google-services.json no build nativo (prebuild + rebuild).",
      e
    );
    return null;
  }
}

/** Pede permissão, obtém Expo Push Token e associa ao usuário logado. */
export async function registerDeviceForPush() {
  if (!pushConfigured()) return;
  try {
    const token = await obtainExpoToken();
    if (!token) return;

    let devicePushToken: string | undefined;
    try {
      const native = await Notifications.getDevicePushTokenAsync();
      if (typeof native.data === "string") devicePushToken = native.data;
    } catch (e) {
      console.warn("[push] getDevicePushTokenAsync falhou (FCM/APNs)", e);
    }

    await registerPushDevice({
      expo_push_token: token,
      device_push_token: devicePushToken,
      platform: Platform.OS === "ios" ? "ios" : "android",
      device_id: await stableDeviceId(),
      app_version: Constants.expoConfig?.version,
    });
    console.log("[push] device registrado no backend");
  } catch (e) {
    console.warn("[push] registerDeviceForPush falhou", e);
  }
}

/** Desliga o device no backend (logout). */
export async function unregisterCurrentDevice() {
  const token = lastExpoToken;
  lastExpoToken = null;
  if (!token || !pushConfigured()) return;
  try {
    await unregisterPushDevice(token);
  } catch (e) {
    console.warn("[push] unregisterCurrentDevice falhou", e);
  }
}
