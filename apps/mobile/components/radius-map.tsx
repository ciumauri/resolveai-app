/**
 * Fallback tipado. Em runtime o Metro usa:
 * - `radius-map.web.tsx` no browser
 * - `radius-map.native.tsx` no iOS/Android
 * (este arquivo não entra no bundle web/nativo quando os de plataforma existem)
 */
export {
  FOZ_COORDS,
  resolveCurrentLocation,
  RadiusMapPreview,
  type MapCoords,
  type RadiusMapPreviewProps,
} from "./radius-map.web";
