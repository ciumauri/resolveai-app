import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@/lib/theme";

/** Tab bar acima da barra de navegação do sistema (estilo apps nativos). */
export function useAppTabBarStyle() {
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, 10);
  return {
    backgroundColor: colors.cream,
    borderTopColor: colors.border,
    borderTopWidth: 1,
    height: 52 + bottom,
    paddingTop: 6,
    paddingBottom: bottom,
    elevation: 8,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: -2 },
  };
}

/** Esconde a tab bar (chat, job, formulários). */
export const hiddenTabBar = { display: "none" as const };
