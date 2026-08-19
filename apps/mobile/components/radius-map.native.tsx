import {
  ActivityIndicator,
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

function regionForRadius(coords: MapCoords, radiusKm: number) {
  const delta = Math.max(0.04, (radiusKm * 2.4) / 111);
  return {
    latitude: coords.latitude,
    longitude: coords.longitude,
    latitudeDelta: delta,
    longitudeDelta: delta,
  };
}

/** Mapa nativo (iOS/Android) — react-native-maps. */
export function RadiusMapPreview({
  radiusKm,
  coords,
  loading,
  onRequestLocation,
  height = 180,
}: RadiusMapPreviewProps) {
  const center = coords || FOZ_COORDS;
  const region = regionForRadius(center, radiusKm);

  return (
    <View style={[styles.wrap, { height }]}>
      <MapView
        style={StyleSheet.absoluteFill}
        provider={Platform.OS === "android" ? PROVIDER_GOOGLE : undefined}
        region={region}
        pitchEnabled={false}
        rotateEnabled={false}
        toolbarEnabled={false}
        showsUserLocation
        showsMyLocationButton={false}
      >
        <Marker coordinate={center} pinColor={colors.brand} />
        <Circle
          center={center}
          radius={radiusKm * 1000}
          strokeWidth={2}
          strokeColor={colors.brand}
          fillColor="rgba(255, 91, 34, 0.18)"
        />
      </MapView>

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
    ...StyleSheet.absoluteFill,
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
});
