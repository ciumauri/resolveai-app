import * as Location from "expo-location";

/** Centro de Foz — fallback se GPS negar / falhar */
export const FOZ_COORDS = { latitude: -25.5165, longitude: -54.5854 };

export type MapCoords = { latitude: number; longitude: number };

export type RadiusMapPreviewProps = {
  radiusKm: number;
  coords: MapCoords | null;
  loading?: boolean;
  onRequestLocation?: () => void;
  height?: number;
};

function formatBaseLabel(place: Location.LocationGeocodedAddress): string {
  const bairro = place.district || place.subregion || place.name || "";
  const city = place.city || place.subregion || "Foz do Iguaçu";
  if (bairro && city && bairro !== city) return `${bairro} — ${city}`;
  return city || "Foz do Iguaçu";
}

export async function resolveCurrentLocation(): Promise<{
  coords: MapCoords;
  baseLabel?: string;
  fromGps: boolean;
}> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      return { coords: FOZ_COORDS, fromGps: false };
    }
    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    const coords = {
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
    };
    let baseLabel: string | undefined;
    try {
      const places = await Location.reverseGeocodeAsync(coords);
      if (places[0]) baseLabel = formatBaseLabel(places[0]);
    } catch {
      /* reverse opcional */
    }
    return { coords, baseLabel, fromGps: true };
  } catch {
    return { coords: FOZ_COORDS, fromGps: false };
  }
}
