import { colors } from "@/lib/theme";
import { useTabBarBottomInset } from "@/lib/safe-area";

const TAB_BAR_CONTENT_HEIGHT = 52;

/** Tab bar acima da barra de navegação do sistema (estilo apps nativos). */
export function useAppTabBarStyle() {
  const bottom = useTabBarBottomInset();
  return {
    backgroundColor: colors.cream,
    borderTopColor: colors.border,
    borderTopWidth: 1,
    height: TAB_BAR_CONTENT_HEIGHT + bottom,
    paddingTop: 6,
    paddingBottom: bottom,
    elevation: 8,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: -2 },
  };
}

/** Evita padding duplo — o inset inferior já entra no tabBarStyle. */
export const appTabBarSafeAreaInsets = { top: 0, right: 0, bottom: 0, left: 0 };

/** Esconde a tab bar (chat, job, formulários). */
export const hiddenTabBar = { display: "none" as const };
