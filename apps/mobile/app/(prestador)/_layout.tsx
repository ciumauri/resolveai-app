import { Tabs } from "expo-router";
import { Text } from "react-native";
import { AuthGate } from "@/components/auth-gate";
import { TabBarIcon } from "@/components/tab-bar-icon";
import { appTabBarSafeAreaInsets, hiddenTabBar, useAppTabBarStyle } from "@/lib/tab-bar";
import { useUnreadMessages } from "@/lib/unread";
import { colors, fonts } from "@/lib/theme";

function TabLabel({ label, focused }: { label: string; focused: boolean }) {
  return (
    <Text
      style={{
        fontFamily: fonts.bodySemi,
        fontSize: 10,
        color: focused ? colors.brand : colors.muted,
      }}
    >
      {label}
    </Text>
  );
}

export default function PrestadorLayout() {
  const tabBarStyle = useAppTabBarStyle();
  const { total: unread } = useUnreadMessages();

  return (
    <AuthGate allow={["PRESTADOR", "GERENTE", "ADMIN"]}>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: colors.brand,
          tabBarInactiveTintColor: colors.muted,
          tabBarStyle,
          safeAreaInsets: appTabBarSafeAreaInsets,
          headerShown: false,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Demandas",
            tabBarIcon: ({ focused }) => <TabBarIcon name="demandas" focused={focused} />,
            tabBarLabel: ({ focused }) => <TabLabel label="Demandas" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="jobs"
          options={{
            title: "Meus jobs",
            tabBarIcon: ({ focused }) => <TabBarIcon name="jobs" focused={focused} />,
            tabBarLabel: ({ focused }) => <TabLabel label="Meus jobs" focused={focused} />,
            tabBarBadge: unread || undefined,
            tabBarBadgeStyle: { backgroundColor: colors.brand, fontSize: 10 },
          }}
        />
        <Tabs.Screen
          name="carteira"
          options={{
            title: "Carteira",
            tabBarIcon: ({ focused }) => <TabBarIcon name="carteira" focused={focused} />,
            tabBarLabel: ({ focused }) => <TabLabel label="Carteira" focused={focused} />,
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
        <Tabs.Screen
          name="orcar/[id]"
          options={{ href: null, title: "Orçar", tabBarStyle: hiddenTabBar }}
        />
        <Tabs.Screen
          name="job/[id]/index"
          options={{ href: null, title: "Job", tabBarStyle: hiddenTabBar }}
        />
        <Tabs.Screen
          name="job/[id]/chat"
          options={{ href: null, title: "Chat", headerShown: false, tabBarStyle: hiddenTabBar }}
        />
      </Tabs>
    </AuthGate>
  );
}
