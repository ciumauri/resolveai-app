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
import { registerDeviceForPush, showPushInForeground } from "@/lib/push";
import { colors } from "@/lib/theme";
import { Loader } from "@/components/ui";
import { PushRouter } from "@/components/push-router";

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  // Native Notify — registro do device (guia oficial)
  registerDeviceForPush();
  showPushInForeground();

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
      <PushRouter />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.cream },
        }}
      />

    </AuthProvider>
  );
}
