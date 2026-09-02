import { Component, type ErrorInfo, type ReactNode } from "react";
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import MapView, { Circle, Marker, PROVIDER_GOOGLE } from "react-native-maps";
import { colors, fonts } from "@/lib/theme";
import {
  FOZ_COORDS,
  type MapCoords,
  type RadiusMapPreviewProps,
} from "./radius-map-shared";

export {
  FOZ_COORDS,
  resolveCurrentLocation,
  type MapCoords,
  type RadiusMapPreviewProps,
} from "./radius-map-shared";

const MAPS_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || "";

function regionForRadius(coords: MapCoords, radiusKm: number) {
  const delta = Math.max(0.04, (radiusKm * 2.4) / 111);
  return {
    latitude: coords.latitude,
    longitude: coords.longitude,
    latitudeDelta: delta,
    longitudeDelta: delta,
  };
}

function zoomForRadius(radiusKm: number) {
  if (radiusKm <= 5) return 14;
  if (radiusKm <= 10) return 13;
  if (radiusKm <= 15) return 12;
  return 11;
}

function circleDiameter(radiusKm: number) {
  const t = Math.max(0, Math.min(1, (radiusKm - 2) / 18));
  return 56 + t * 120;
}

function staticMapUri(center: MapCoords, radiusKm: number) {
  if (!MAPS_KEY) return null;
  const zoom = zoomForRadius(radiusKm);
  const params = new URLSearchParams({
    center: `${center.latitude},${center.longitude}`,
    zoom: String(zoom),
    size: "640x360",
    scale: "2",
    maptype: "roadmap",
    markers: `color:0xF2B705|${center.latitude},${center.longitude}`,
    key: MAPS_KEY,
  });
  return `https://maps.googleapis.com/maps/api/staticmap?${params.toString()}`;
}

class MapErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (__DEV__) {
      console.warn("[RadiusMapPreview] MapView falhou — usando prévia estática.", error, info);
    }
  }

  render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

function MapChrome({
  radiusKm,
  coords,
  loading,
  onRequestLocation,
  height = 180,
  children,
}: RadiusMapPreviewProps & { children: ReactNode }) {
  return (
    <View style={[styles.wrap, { height }]}>
      {children}

      {(loading || !coords) && (
        <View style={styles.overlay}>
          {loading ? (
            <ActivityIndicator color={colors.brand} />
          ) : (
            <Pressable onPress={onRequestLocation} style={styles.cta}>
              <Text style={styles.ctaText}>Usar minha localização</Text>
            </Pressable>
          )}
        </View>
      )}

      <View style={styles.badge}>
        <Text style={styles.badgeText}>
          {coords ? `Raio ${radiusKm} km` : "Aguardando GPS…"}
        </Text>
      </View>
    </View>
  );
}

/**
 * Android: Static Maps + círculo overlay.
 * Evita crash do MapView quando a API key não está no AndroidManifest
 * (comum em APKs gerados antes do app.config injetar a key).
 */
function AndroidStaticMapsPreview({
  radiusKm,
  coords,
  loading,
  onRequestLocation,
  height = 180,
}: RadiusMapPreviewProps) {
  const center = coords || FOZ_COORDS;
  const uri = staticMapUri(center, radiusKm);
  const diameter = circleDiameter(radiusKm);

  return (
    <MapChrome
      radiusKm={radiusKm}
      coords={coords}
      loading={loading}
      onRequestLocation={onRequestLocation}
      height={height}
    >
      <View style={styles.staticMap}>
        {uri ? (
          <Image source={{ uri }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
        ) : null}
        <View
          pointerEvents="none"
          style={[
            styles.staticCircle,
            {
              width: diameter,
              height: diameter,
              borderRadius: diameter / 2,
            },
          ]}
        />
        {!uri ? <View style={styles.staticPin} /> : null}
      </View>
    </MapChrome>
  );
}

function NativeInteractiveMap({
  radiusKm,
  coords,
  loading,
  onRequestLocation,
  height = 180,
}: RadiusMapPreviewProps) {
  const center = coords || FOZ_COORDS;
  const region = regionForRadius(center, radiusKm);

  return (
    <MapChrome
      radiusKm={radiusKm}
      coords={coords}
      loading={loading}
      onRequestLocation={onRequestLocation}
      height={height}
    >
      <MapView
        style={StyleSheet.absoluteFill}
        provider={Platform.OS === "android" ? PROVIDER_GOOGLE : undefined}
        initialRegion={region}
        region={region}
        pitchEnabled={false}
        rotateEnabled={false}
        toolbarEnabled={false}
        showsUserLocation={false}
        showsMyLocationButton={false}
      >
        <Marker coordinate={center} pinColor={colors.brand} />
        <Circle
          center={center}
          radius={radiusKm * 1000}
          strokeWidth={2}
          strokeColor={colors.brand}
          fillColor="rgba(242, 183, 5, 0.22)"
        />
      </MapView>
    </MapChrome>
  );
}

/**
 * Mapa nativo:
 * - iOS → MapView (Apple Maps)
 * - Android → Static Maps via HTTP (não depende da key no AndroidManifest)
 * - Se MapView falhar no JS → cai no Static Maps
 */
export function RadiusMapPreview(props: RadiusMapPreviewProps) {
  if (Platform.OS === "android") {
    return <AndroidStaticMapsPreview {...props} />;
  }

  return (
    <MapErrorBoundary fallback={<AndroidStaticMapsPreview {...props} />}>
      <NativeInteractiveMap {...props} />
    </MapErrorBoundary>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 10,
    marginBottom: 16,
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.borderStrong,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(242, 238, 231, 0.55)",
  },
  cta: {
    backgroundColor: colors.ink,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  ctaText: {
    fontFamily: fonts.bodySemi,
    color: colors.cream,
    fontSize: 14,
  },
  badge: {
    position: "absolute",
    bottom: 10,
    right: 12,
    backgroundColor: "rgba(251, 248, 243, 0.94)",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  badgeText: {
    fontFamily: fonts.bodySemi,
    fontSize: 11,
    color: colors.ink,
  },
  staticMap: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#E8EFE0",
  },
  staticCircle: {
    position: "absolute",
    backgroundColor: "rgba(242, 183, 5, 0.22)",
    borderWidth: 2,
    borderColor: colors.brand,
  },
  staticPin: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.brand,
    borderWidth: 2,
    borderColor: colors.white,
  },
});
