import { createElement, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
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

type GMaps = {
  maps: {
    Map: new (el: HTMLElement, opts: Record<string, unknown>) => {
      setCenter: (c: { lat: number; lng: number }) => void;
      fitBounds: (b: unknown, p?: number) => void;
    };
    Marker: new (opts: Record<string, unknown>) => {
      setPosition: (c: { lat: number; lng: number }) => void;
    };
    Circle: new (opts: Record<string, unknown>) => {
      setCenter: (c: { lat: number; lng: number }) => void;
      setRadius: (m: number) => void;
      getBounds: () => unknown;
    };
  };
};

function getGoogle(): GMaps | null {
  if (typeof window === "undefined") return null;
  return (window as unknown as { google?: GMaps }).google || null;
}

function loadGoogleMapsScript(apiKey: string): Promise<void> {
  const g = getGoogle();
  if (g?.maps) return Promise.resolve();
  const w = window as unknown as { __resolveaiMapsPromise?: Promise<void> };
  if (w.__resolveaiMapsPromise) return w.__resolveaiMapsPromise;
  w.__resolveaiMapsPromise = new Promise((resolve, reject) => {
    const existing = document.getElementById("resolveai-gmaps");
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject());
      return;
    }
    const s = document.createElement("script");
    s.id = "resolveai-gmaps";
    s.async = true;
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}`;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Falha ao carregar Google Maps"));
    document.head.appendChild(s);
  });
  return w.__resolveaiMapsPromise;
}

function WebGoogleMap({ center, radiusKm }: { center: MapCoords; radiusKm: number }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<InstanceType<GMaps["maps"]["Map"]> | null>(null);
  const circleRef = useRef<InstanceType<GMaps["maps"]["Circle"]> | null>(null);
  const markerRef = useRef<InstanceType<GMaps["maps"]["Marker"]> | null>(null);
  const [mode, setMode] = useState<"loading" | "js" | "embed">(MAPS_KEY ? "loading" : "embed");

  useEffect(() => {
    if (!MAPS_KEY) {
      setMode("embed");
      return;
    }
    let cancelled = false;
    loadGoogleMapsScript(MAPS_KEY)
      .then(() => {
        if (!cancelled) setMode("js");
      })
      .catch(() => {
        if (!cancelled) setMode("embed");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (mode !== "js") return;
    const g = getGoogle();
    const el = containerRef.current;
    if (!g?.maps || !el) return;

    const latLng = { lat: center.latitude, lng: center.longitude };
    if (!mapRef.current) {
      mapRef.current = new g.maps.Map(el, {
        center: latLng,
        zoom: 12,
        disableDefaultUI: true,
        clickableIcons: false,
      });
      markerRef.current = new g.maps.Marker({ map: mapRef.current, position: latLng });
      circleRef.current = new g.maps.Circle({
        map: mapRef.current,
        center: latLng,
        radius: radiusKm * 1000,
        strokeColor: colors.brand,
        strokeOpacity: 1,
        strokeWeight: 2,
        fillColor: colors.brand,
        fillOpacity: 0.18,
      });
    } else {
      mapRef.current.setCenter(latLng);
      markerRef.current?.setPosition(latLng);
      circleRef.current?.setCenter(latLng);
      circleRef.current?.setRadius(radiusKm * 1000);
    }
    const bounds = circleRef.current?.getBounds();
    if (bounds) mapRef.current.fitBounds(bounds, 28);
  }, [mode, center.latitude, center.longitude, radiusKm]);

  if (mode === "embed") {
    return <WebMapsEmbedFallback center={center} radiusKm={radiusKm} />;
  }

  if (mode === "loading") {
    return (
      <View style={[StyleSheet.absoluteFill, styles.fallback]}>
        <ActivityIndicator color={colors.brand} />
      </View>
    );
  }

  return createElement("div", {
    ref: containerRef,
    style: { position: "absolute", inset: 0, width: "100%", height: "100%" },
  });
}

function WebMapsEmbedFallback({
  center,
  radiusKm,
}: {
  center: MapCoords;
  radiusKm: number;
}) {
  const zoom = radiusKm <= 5 ? 14 : radiusKm <= 10 ? 13 : radiusKm <= 15 ? 12 : 11;
  const src = `https://maps.google.com/maps?q=${center.latitude},${center.longitude}&z=${zoom}&output=embed`;
  const t = Math.max(0, Math.min(1, (radiusKm - 2) / 18));
  const diameter = 56 + t * 120;

  return createElement(
    "div",
    { style: { position: "absolute", inset: 0, width: "100%", height: "100%" } },
    createElement("iframe", {
      src,
      title: "Mapa de atendimento",
      style: { border: 0, width: "100%", height: "100%" },
      loading: "lazy",
      referrerPolicy: "no-referrer-when-downgrade",
    }),
    createElement(
      "div",
      {
        style: {
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          pointerEvents: "none",
        },
      },
      createElement("div", {
        style: {
          width: diameter,
          height: diameter,
          borderRadius: "50%",
          background: "rgba(255, 91, 34, 0.18)",
          border: `1.5px solid ${colors.brand}`,
        },
      })
    )
  );
}

/** Mapa web — Google Maps JS / embed (sem react-native-maps). */
export function RadiusMapPreview({
  radiusKm,
  coords,
  loading,
  onRequestLocation,
  height = 180,
}: RadiusMapPreviewProps) {
  const center = coords || FOZ_COORDS;

  return (
    <View style={[styles.wrap, { height }]}>
      <WebGoogleMap center={center} radiusKm={radiusKm} />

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
  fallback: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.borderStrong,
  },
});
