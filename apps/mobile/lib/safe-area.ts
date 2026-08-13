import { Platform, StatusBar } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/**
 * No Android (edge-to-edge / status bar transparente) o inset do topo
 * às vezes vem 0 — aí o conteúdo cobre a hora. Nunca deixar abaixo da
 * altura real da status bar.
 */
function minTopInset() {
  if (Platform.OS === "web") return 0;
  if (Platform.OS === "android") return StatusBar.currentHeight ?? 32;
  return 44;
}

export function useSafeTopPad(extra = 0) {
  const insets = useSafeAreaInsets();
  return Math.max(insets.top, minTopInset()) + extra;
}

/**
 * Padding inferior para conteúdo / sheets / footers sticky
 * (barra do sistema + margem dos botões).
 */
export function useSafeBottomPad(extra = 32) {
  const insets = useSafeAreaInsets();
  return Math.max(insets.bottom, 16) + extra;
}
