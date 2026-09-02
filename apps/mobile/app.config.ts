import type { ConfigContext, ExpoConfig } from "expo/config";

const base = require("./app.json").expo as ExpoConfig;

/** Injeta a chave do Google Maps no manifest nativo (Android/iOS) a partir do .env. */
export default ({ config }: ConfigContext): ExpoConfig => {
  const mapsKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || "";

  return {
    ...base,
    ...config,
    ios: {
      ...base.ios,
      config: {
        ...(base.ios as { config?: Record<string, unknown> } | undefined)?.config,
        googleMapsApiKey: mapsKey,
      },
    },
    android: {
      ...base.android,
      config: {
        ...(base.android as { config?: Record<string, unknown> } | undefined)?.config,
        googleMaps: {
          apiKey: mapsKey,
        },
      },
    },
  };
};
