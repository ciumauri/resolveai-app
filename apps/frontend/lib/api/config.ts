/**
 * Configuração da API — padrão TubeQuant:
 * no browser de produção usa a mesma origem (/api → rewrite no Next/Vercel).
 */

export const PRODUCTION_API_HOST = "api-resolveai.registraae.com"

export function getApiBaseUrlFromEnv(
  env: NodeJS.ProcessEnv | Record<string, string | undefined> = process.env,
  win?: Window
): string {
  const envUrl = (env.NEXT_PUBLIC_SERVER_URL || env.NEXT_PUBLIC_API_URL || "").trim()
  if (envUrl) {
    if (envUrl.includes("backend:8000")) return "http://localhost:8000"
    const cleaned = envUrl.replace(/\/$/, "")
    // Esses hosts estão no Cloudflare→Vercel; o fetch tem que ser same-origin
    // para o rewrite /api ir ao droplet.
    const isVercelFrontedApi =
      cleaned.includes("api-resolveai.registraae.com") ||
      cleaned.includes("api.resolveai.registraae.com")
    if (!isVercelFrontedApi) return cleaned
  }

  const hostname = win?.location?.hostname
  if (hostname) {
    const isLocal =
      hostname === "localhost" || hostname === "127.0.0.1" || hostname === "0.0.0.0"
    return isLocal ? "http://localhost:8000" : ""
  }

  const isProd =
    env.VERCEL === "1" ||
    Boolean(env.NEXT_PUBLIC_VERCEL_URL) ||
    env.NODE_ENV === "production"
  return isProd ? "" : "http://localhost:8000"
}

export const getApiBaseUrl = () =>
  getApiBaseUrlFromEnv(
    process.env,
    typeof window !== "undefined" ? window : undefined
  )

export const API_BASE_URL = getApiBaseUrl()

export const API_ENDPOINTS = {
  albums: "/api/albums/",
  album: (id: string) => `/api/albums/${id}`,
  photographer: (id: string) => `/api/photographers/${id}`,
  photographerBySlug: (slug: string) => `/api/photographers/by-slug/${slug}`,
  photosByAlbum: (albumId: string) => `/api/photos/album/${albumId}`,
  photoDownload: (id: string) => `/api/photos/${id}/download`,
  dashboardStats: "/api/dashboard/stats",
  dashboardWallet: "/api/dashboard/wallet",
  albumsMine: "/api/albums/mine",
} as const
