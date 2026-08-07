import { useSafeAreaInsets } from "react-native-safe-area-context";

/**
 * Padding inferior para conteúdo / sheets / footers sticky
 * (barra do sistema + margem dos botões).
 */
export function useSafeBottomPad(extra = 32) {
  const insets = useSafeAreaInsets();
  return Math.max(insets.bottom, 16) + extra;
}
