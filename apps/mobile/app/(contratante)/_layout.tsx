import { Tabs } from "expo-router";
import { AuthGate } from "@/components/auth-gate";
import { colors } from "@/lib/theme";

export default function ContratanteLayout() {
  return (
    <AuthGate allow={["CONTRATANTE"]}>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: colors.brand,
          tabBarInactiveTintColor: colors.muted,
          tabBarStyle: { backgroundColor: colors.cream, borderTopColor: colors.ink + "22" },
          headerStyle: { backgroundColor: colors.cream },
          headerTintColor: colors.ink,
        }}
      >
        <Tabs.Screen name="index" options={{ title: "Início" }} />
        <Tabs.Screen name="pedidos" options={{ title: "Pedidos" }} />
        <Tabs.Screen name="conta" options={{ title: "Conta" }} />
        <Tabs.Screen name="descrever" options={{ href: null, title: "Descrever" }} />
        <Tabs.Screen name="pedido/[id]" options={{ href: null, title: "Pedido" }} />
        <Tabs.Screen name="checkout/[orderId]" options={{ href: null, title: "Checkout" }} />
      </Tabs>
    </AuthGate>
  );
}
