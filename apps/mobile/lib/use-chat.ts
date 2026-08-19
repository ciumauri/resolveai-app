import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { listMessages, sendMessage, type ChatMessage } from "@/lib/api";
import { friendlyErrorMessage } from "@/lib/errors";
import { refreshUnread } from "@/lib/unread";

/** Enquanto a tela está aberta, busca mensagens novas neste intervalo. */
const POLL_MS = 6000;

/**
 * Chat do pedido no servidor: carrega o histórico, acompanha as respostas
 * enquanto a tela está em foco e marca as recebidas como lidas.
 */
export function useChat(requestId: string, prestadorId?: string | null) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const loadedOnce = useRef(false);

  const refresh = useCallback(async () => {
    try {
      setMessages(await listMessages(requestId, prestadorId));
      setError(null);
    } catch (e) {
      // Falha no polling não deve apagar a conversa já visível
      if (!loadedOnce.current) setError(friendlyErrorMessage(e));
      return;
    } finally {
      loadedOnce.current = true;
    }
    // Abrir a lista marca como lidas no servidor — reflete nos badges
    refreshUnread();
  }, [requestId, prestadorId]);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      const tick = () => {
        if (alive) refresh();
      };
      tick();
      const timer = setInterval(tick, POLL_MS);
      return () => {
        alive = false;
        clearInterval(timer);
      };
    }, [refresh])
  );

  const send = useCallback(
    async (text: string) => {
      const body = text.trim();
      if (!body) return false;
      setSending(true);
      try {
        const msg = await sendMessage(requestId, body, prestadorId);
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        setError(null);
        return true;
      } catch (e) {
        setError(friendlyErrorMessage(e));
        return false;
      } finally {
        setSending(false);
      }
    },
    [requestId, prestadorId]
  );

  return { messages, error, sending, send, refresh };
}
