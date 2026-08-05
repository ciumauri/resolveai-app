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
import { colors } from "@/lib/theme";
import { Loader } from "@/components/ui";

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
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
        <Stack.Screen name="login" options={{ title: "Entrar" }} />
        <Stack.Screen name="cadastro" options={{ title: "Criar conta" }} />
        <Stack.Screen name="recuperar-senha" options={{ title: "Recuperar senha" }} />
        <Stack.Screen name="nova-senha" options={{ title: "Nova senha", headerBackVisible: false }} />
        <Stack.Screen name="(contratante)" options={{ headerShown: false }} />
        <Stack.Screen name="(prestador)" options={{ headerShown: false }} />
        <Stack.Screen name="prestador-codigo" options={{ title: "Código de indicação" }} />
      </Stack>
    </AuthProvider>
  );
}
