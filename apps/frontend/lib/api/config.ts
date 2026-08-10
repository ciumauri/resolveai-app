/**
 * Configuração da API — resolveai-app
 *
 * Next.js só embute `NEXT_PUBLIC_*` com acesso estático
 * (`process.env.NEXT_PUBLIC_SERVER_URL`). Não passar `process.env` inteiro.
 */

export function getApiBaseUrlFromEnv(
  envUrl: string | undefined,
  win: Window | undefined
): string {
  if (envUrl && envUrl.includes("backend:8000")) {
    return "http://localhost:8000"
  }

  if (envUrl) {
    return envUrl
  }

  if (typeof win !== "undefined") {
    const hostname = win.location.hostname
    if (hostname === "localhost" || hostname === "127.0.0.1" || hostname.includes("localhost")) {
      return "http://localhost:8000"
    }
  }

  return "http://localhost:8000"
}

export const getApiBaseUrl = () =>
  getApiBaseUrlFromEnv(
    process.env.NEXT_PUBLIC_SERVER_URL || process.env.NEXT_PUBLIC_API_URL,
    typeof window !== "undefined" ? window : undefined
  )

export const API_BASE_URL = getApiBaseUrl()

export const API_ENDPOINTS = {
  health: "/health",
  register: "/api/auth/register",
  login: "/api/auth/login",
  refresh: "/api/auth/refresh",
  me: "/api/auth/me",
  forgotPassword: "/api/auth/forgot-password",
  resetPassword: "/api/auth/reset-password",
} as const
