import { useEffect } from "react";
import { Platform } from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/lib/auth";
import { parsePushData, type PushPayload } from "@/lib/push";
import { refreshUnread } from "@/lib/unread";

/** Toque em notificação recebido antes do app abrir só deve navegar uma vez. */
let coldStartHandled = false;

function destination(payload: PushPayload, isProvider: boolean): string | null {
  const id = payload.requestId;
  if (!id) return null;
  switch (payload.type) {
    case "new_message": {
      if (isProvider) return `/(prestador)/job/${id}/chat`;
      const thread = payload.prestadorId ? `?prestador=${payload.prestadorId}` : "";
      return `/(contratante)/pedido/${id}/chat${thread}`;
    }
    case "new_request":
      return isProvider ? `/(prestador)/orcar/${id}` : null;
    case "new_quote":
    case "quote_updated":
      return isProvider ? null : `/(contratante)/pedido/${id}/orcamentos`;
    case "quote_accepted":
      return isProvider ? `/(prestador)/job/${id}` : null;
    case "quote_rejected":
      return isProvider ? `/(prestador)/jobs` : null;
    default:
      return null;
  }
}

/** Leva o usuário para a tela do evento quando ele toca na notificação. */
export function PushRouter() {
  const { user } = useAuth();

  useEffect(() => {
    if (!user || Platform.OS === "web") return;

    let Notifications: {
      addNotificationResponseReceivedListener: (cb: (r: unknown) => void) => {
        remove: () => void;
      };
      addNotificationReceivedListener: (cb: (n: unknown) => void) => {
        remove: () => void;
      };
      getLastNotificationResponseAsync: () => Promise<unknown>;
    };
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      Notifications = require("expo-notifications");
    } catch {
      return;
    }

    const isProvider = user.role !== "CONTRATANTE";

    const payloadFrom = (data: unknown) => parsePushData(data);

    const handleTap = (response: unknown) => {
      const content = (
        response as { notification?: { request?: { content?: { data?: unknown } } } }
      )?.notification?.request?.content;
      const payload = payloadFrom(content?.data);
      if (payload.type === "new_message") refreshUnread();
      const path = destination(payload, isProvider);
      if (path) router.push(path as never);
    };

    const handleReceived = (notification: unknown) => {
      const data = (
        notification as { request?: { content?: { data?: unknown } } }
      )?.request?.content?.data;
      if (payloadFrom(data).type === "new_message") refreshUnread();
    };

    const tap = Notifications.addNotificationResponseReceivedListener(handleTap);
    const received = Notifications.addNotificationReceivedListener(handleReceived);

    if (!coldStartHandled) {
      coldStartHandled = true;
      Notifications.getLastNotificationResponseAsync()
        .then((last) => {
          if (last) handleTap(last);
        })
        .catch(() => {});
    }

    return () => {
      tap.remove();
      received.remove();
    };
  }, [user]);

  return null;
}
