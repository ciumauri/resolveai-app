import { Tabs } from "expo-router";
import { AuthGate } from "@/components/auth-gate";
import { colors } from "@/lib/theme";

export default function PrestadorLayout() {
  return (
    <AuthGate allow={["PRESTADOR", "GERENTE", "ADMIN"]}>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: colors.brand,
          tabBarInactiveTintColor: colors.muted,
          tabBarStyle: { backgroundColor: colors.cream, borderTopColor: colors.ink + "22" },
          headerStyle: { backgroundColor: colors.cream },
          headerTintColor: colors.ink,
        }}
      >
        <Tabs.Screen name="index" options={{ title: "Demandas" }} />
        <Tabs.Screen name="jobs" options={{ title: "Jobs" }} />
        <Tabs.Screen name="carteira" options={{ title: "Carteira" }} />
        <Tabs.Screen name="conta" options={{ title: "Conta" }} />
        <Tabs.Screen name="orcar/[id]" options={{ href: null, title: "Orçar" }} />
        <Tabs.Screen name="job/[id]" options={{ href: null, title: "Job" }} />
      </Tabs>
    </AuthGate>
  );
}
