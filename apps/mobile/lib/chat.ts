import AsyncStorage from "@react-native-async-storage/async-storage";

export type ChatMessage = {
  id: string;
  text: string;
  mine: boolean;
  at: string;
  system?: boolean;
};

function key(requestId: string) {
  return `resolveai_chat_${requestId}`;
}

export async function loadChat(requestId: string): Promise<ChatMessage[]> {
  try {
    const raw = await AsyncStorage.getItem(key(requestId));
    if (!raw) return [];
    return JSON.parse(raw) as ChatMessage[];
  } catch {
    return [];
  }
}

export async function appendChat(
  requestId: string,
  message: Omit<ChatMessage, "id" | "at"> & { id?: string; at?: string }
): Promise<ChatMessage[]> {
  const list = await loadChat(requestId);
  const next: ChatMessage = {
    id: message.id || `${Date.now()}`,
    text: message.text,
    mine: message.mine,
    system: message.system,
    at: message.at || new Date().toISOString(),
  };
  list.push(next);
  await AsyncStorage.setItem(key(requestId), JSON.stringify(list));
  return list;
}
