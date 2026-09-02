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

/** Barra de navegação do Android (3 botões) quando edge-to-edge reporta inset 0. */
function minBottomInset() {
  if (Platform.OS === "android") return 48;
  return 0;
}

/** Inset inferior da tab bar — respeita gesture nav quando o sistema informa valor > 0. */
export function useTabBarBottomInset() {
  const insets = useSafeAreaInsets();
  return Math.max(insets.bottom, minBottomInset());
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
  return Math.max(insets.bottom, minBottomInset(), 16) + extra;
}
