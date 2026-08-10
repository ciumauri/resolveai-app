import { useEffect, useState } from "react";
import { getUnreadMessages, type UnreadMessages } from "@/lib/api";

const POLL_MS = 15000;
const EMPTY: UnreadMessages = { total: 0, by_request: {}, by_thread: {} };

/**
 * Contagem de mensagens não lidas compartilhada pelos badges: um único
 * polling atende todas as telas e qualquer uma pode pedir atualização.
 */
let current: UnreadMessages = EMPTY;
const listeners = new Set<(u: UnreadMessages) => void>();
let timer: ReturnType<typeof setInterval> | null = null;

export async function refreshUnread() {
  try {
    current = await getUnreadMessages();
  } catch {
    return;
  }
  listeners.forEach((notify) => notify(current));
}

export function resetUnread() {
  current = EMPTY;
  listeners.forEach((notify) => notify(current));
}

export function useUnreadMessages(): UnreadMessages {
  const [state, setState] = useState(current);

  useEffect(() => {
    listeners.add(setState);
    if (!timer) timer = setInterval(refreshUnread, POLL_MS);
    refreshUnread();
    return () => {
      listeners.delete(setState);
      if (listeners.size === 0 && timer) {
        clearInterval(timer);
        timer = null;
      }
    };
  }, []);

  return state;
}

/** Não lidas de um pedido específico (todas as conversas dele). */
export function useUnreadForRequest(requestId?: string | null): number {
  const unread = useUnreadMessages();
  if (!requestId) return 0;
  return unread.by_request[requestId] ?? 0;
}

/** Não lidas da conversa com um prestador específico. */
export function useUnreadForThread(
  requestId?: string | null,
  prestadorId?: string | null
): number {
  const unread = useUnreadMessages();
  if (!requestId || !prestadorId) return 0;
  return unread.by_thread[`${requestId}:${prestadorId}`] ?? 0;
}
