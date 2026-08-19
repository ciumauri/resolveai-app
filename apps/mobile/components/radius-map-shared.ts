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

export type ServiceAddressFromGps = {
  coords: MapCoords;
  fromGps: boolean;
  street?: string;
  neighborhood?: string;
  cityName?: string;
  baseLabel?: string;
};

function formatBaseLabel(place: Location.LocationGeocodedAddress): string {
  const bairro = place.district || place.subregion || place.name || "";
  const city = place.city || place.subregion || "Foz do Iguaçu";
  if (bairro && city && bairro !== city) return `${bairro} — ${city}`;
  return city || "Foz do Iguaçu";
}

function streetFromPlace(place: Location.LocationGeocodedAddress): string {
  const street = place.street || place.name || "";
  const num = place.streetNumber || "";
  if (street && num) return `${street}, ${num}`;
  return street || "";
}

export function normalizePlaceName(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Casa cidade da lista ativa com o nome vindo do GPS. */
export function matchCityId(
  cities: Array<{ id: string; name: string }>,
  cityName?: string | null
): string | null {
  if (!cityName || !cities.length) return null;
  const target = normalizePlaceName(cityName);
  const exact = cities.find((c) => normalizePlaceName(c.name) === target);
  if (exact) return exact.id;
  const partial = cities.find((c) => {
    const n = normalizePlaceName(c.name);
    return n.includes(target) || target.includes(n);
  });
  return partial?.id || null;
}

export async function resolveCurrentLocation(): Promise<{
  coords: MapCoords;
  baseLabel?: string;
  fromGps: boolean;
}> {
  const full = await resolveServiceAddress();
  return {
    coords: full.coords,
    baseLabel: full.baseLabel,
    fromGps: full.fromGps,
  };
}

/** GPS + reverse geocode para preencher endereço do pedido (A3). */
export async function resolveServiceAddress(): Promise<ServiceAddressFromGps> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      return { coords: FOZ_COORDS, fromGps: false, cityName: "Foz do Iguaçu" };
    }
    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    const coords = {
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
    };
    try {
      const places = await Location.reverseGeocodeAsync(coords);
      const place = places[0];
      if (!place) return { coords, fromGps: true };
      const neighborhood =
        place.district ||
        place.subregion ||
        (place.city && place.name !== place.city ? place.name : undefined) ||
        undefined;
      const cityName = place.city || place.subregion || place.region || undefined;
      return {
        coords,
        fromGps: true,
        street: streetFromPlace(place) || undefined,
        neighborhood: neighborhood || undefined,
        cityName: cityName || undefined,
        baseLabel: formatBaseLabel(place),
      };
    } catch {
      return { coords, fromGps: true };
    }
  } catch {
    return { coords: FOZ_COORDS, fromGps: false, cityName: "Foz do Iguaçu" };
  }
}
