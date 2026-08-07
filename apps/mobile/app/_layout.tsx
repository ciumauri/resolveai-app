import { useEffect } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import {
  useFonts,
  Archivo_800ExtraBold,
  Archivo_900Black,
} from "@expo-google-fonts/archivo";
import {
  InstrumentSans_400Regular,
  InstrumentSans_600SemiBold,
} from "@expo-google-fonts/instrument-sans";
import { AuthProvider } from "@/lib/auth";
import { registerDeviceForPush } from "@/lib/push";
import { colors } from "@/lib/theme";
import { Loader } from "@/components/ui";

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  // Native Notify — registro do device (guia oficial)
  registerDeviceForPush();

  const [fontsLoaded] = useFonts({
    Archivo_800ExtraBold,
    Archivo_900Black,
    InstrumentSans_400Regular,
    InstrumentSans_600SemiBold,
  });

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync().catch(() => {});
  }, [fontsLoaded]);

  if (!fontsLoaded) return <Loader />;

  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.cream },
          headerTintColor: colors.ink,
          headerTitleStyle: { fontFamily: "InstrumentSans_600SemiBold" },
          contentStyle: { backgroundColor: colors.cream },
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="cadastro" options={{ headerShown: false }} />
        <Stack.Screen name="recuperar-senha" options={{ headerShown: false }} />
        <Stack.Screen name="nova-senha" options={{ headerShown: false }} />
        <Stack.Screen name="(contratante)" options={{ headerShown: false }} />
        <Stack.Screen name="(prestador)" options={{ headerShown: false }} />
        <Stack.Screen name="prestador-codigo" options={{ headerShown: false }} />
      </Stack>
    </AuthProvider>
  );
}
