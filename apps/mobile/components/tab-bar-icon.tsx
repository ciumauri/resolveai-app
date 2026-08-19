import type { ComponentProps } from "react";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/lib/theme";

type IconName = ComponentProps<typeof Ionicons>["name"];

const MAP = {
  demandas: { active: "list", inactive: "list-outline" },
  jobs: { active: "briefcase", inactive: "briefcase-outline" },
  carteira: { active: "wallet", inactive: "wallet-outline" },
  conta: { active: "person", inactive: "person-outline" },
  inicio: { active: "home", inactive: "home-outline" },
  pedidos: { active: "receipt", inactive: "receipt-outline" },
} as const;

export type TabIconKey = keyof typeof MAP;

export function TabBarIcon({
  name,
  focused,
  size = 22,
}: {
  name: TabIconKey;
  focused: boolean;
  size?: number;
}) {
  const pair = MAP[name];
  const icon = (focused ? pair.active : pair.inactive) as IconName;
  return (
    <Ionicons name={icon} size={size} color={focused ? colors.brand : colors.muted} />
  );
}
