import { Tabs } from "expo-router";
import { Text } from "react-native";
import { AuthGate } from "@/components/auth-gate";
import { TabBarIcon } from "@/components/tab-bar-icon";
import { colors, fonts } from "@/lib/theme";

function TabLabel({ label, focused }: { label: string; focused: boolean }) {
  return (
    <Text
      style={{
        fontFamily: fonts.bodySemi,
        fontSize: 11,
        color: focused ? colors.brand : colors.muted,
      }}
    >
      {label}
    </Text>
  );
}

const hidden = { href: null as null };

export default function ContratanteLayout() {
  return (
    <AuthGate allow={["CONTRATANTE"]}>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: colors.brand,
          tabBarInactiveTintColor: colors.muted,
          tabBarStyle: {
            backgroundColor: colors.cream,
            borderTopColor: colors.border,
            height: 64,
            paddingBottom: 8,
            paddingTop: 6,
          },
          headerStyle: { backgroundColor: colors.cream },
          headerTintColor: colors.ink,
          headerTitleStyle: { fontFamily: fonts.display },
          headerShadowVisible: false,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Início",
            tabBarIcon: ({ focused }) => <TabBarIcon name="inicio" focused={focused} />,
            tabBarLabel: ({ focused }) => <TabLabel label="Início" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="pedidos"
          options={{
            title: "Pedidos",
            tabBarIcon: ({ focused }) => <TabBarIcon name="pedidos" focused={focused} />,
            tabBarLabel: ({ focused }) => <TabLabel label="Pedidos" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="conta"
          options={{
            title: "Conta",
            headerShown: false,
            tabBarIcon: ({ focused }) => <TabBarIcon name="conta" focused={focused} />,
            tabBarLabel: ({ focused }) => <TabLabel label="Conta" focused={focused} />,
          }}
        />
        <Tabs.Screen name="descrever" options={{ ...hidden, title: "Descrever" }} />
        <Tabs.Screen name="pedido/[id]/index" options={{ ...hidden, title: "Pedido" }} />
        <Tabs.Screen name="pedido/[id]/orcamentos" options={{ ...hidden, title: "Orçamentos" }} />
        <Tabs.Screen name="pedido/[id]/andamento" options={{ ...hidden, title: "Andamento" }} />
        <Tabs.Screen name="pedido/[id]/recibo" options={{ ...hidden, title: "Recibo" }} />
        <Tabs.Screen name="pedido/[id]/chamado" options={{ ...hidden, title: "Abrir chamado" }} />
        <Tabs.Screen name="pedido/[id]/chat" options={{ ...hidden, title: "Chat" }} />
        <Tabs.Screen name="prestador/[id]" options={{ ...hidden, title: "Prestador" }} />
        <Tabs.Screen name="checkout/[orderId]" options={{ ...hidden, title: "Checkout" }} />
      </Tabs>
    </AuthGate>
  );
}
