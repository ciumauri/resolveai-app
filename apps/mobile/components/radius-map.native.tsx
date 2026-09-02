import { Component, type ErrorInfo, type ReactNode, useMemo, useState } from "react";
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

/** Google Static Maps — precisa de Maps Static API + key no bundle JS. */
function googleStaticMapUri(center: MapCoords, radiusKm: number) {
  if (!MAPS_KEY) return null;
  const zoom = zoomForRadius(radiusKm);
  return (
    `https://maps.googleapis.com/maps/api/staticmap` +
    `?center=${center.latitude},${center.longitude}` +
    `&zoom=${zoom}&size=640x360&scale=2&maptype=roadmap` +
    `&markers=color:0xF2B705%7C${center.latitude},${center.longitude}` +
    `&key=${encodeURIComponent(MAPS_KEY)}`
  );
}

/** OpenStreetMap estático — funciona sem API key (fallback Android). */
function osmStaticMapUri(center: MapCoords, radiusKm: number) {
  const zoom = zoomForRadius(radiusKm);
  return (
    `https://staticmap.openstreetmap.de/staticmap.php` +
    `?center=${center.latitude},${center.longitude}` +
    `&zoom=${zoom}&size=640x360&maptype=mapnik` +
    `&markers=${center.latitude},${center.longitude},lightblue1`
  );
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
 * Android: imagem estática (Google → OSM) + círculo do raio.
 * Não usa MapView — evita crash quando a key não está no AndroidManifest.
 */
function AndroidStaticMapsPreview({
  radiusKm,
  coords,
  loading,
  onRequestLocation,
  height = 180,
}: RadiusMapPreviewProps) {
  const center = coords || FOZ_COORDS;
  const diameter = circleDiameter(radiusKm);
  const candidates = useMemo(() => {
    const list: string[] = [];
    const g = googleStaticMapUri(center, radiusKm);
    if (g) list.push(g);
    list.push(osmStaticMapUri(center, radiusKm));
    return list;
  }, [center.latitude, center.longitude, radiusKm]);

  const [uriIndex, setUriIndex] = useState(0);
  const uri = candidates[Math.min(uriIndex, candidates.length - 1)] || null;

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
          <Image
            key={uri}
            source={{ uri }}
            style={StyleSheet.absoluteFillObject}
            resizeMode="cover"
            onError={() => {
              setUriIndex((i) => (i + 1 < candidates.length ? i + 1 : i));
            }}
          />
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
});
