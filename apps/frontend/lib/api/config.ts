/**
 * Configuração da API — resolveai-app
 */

export function getApiBaseUrlFromEnv(env: NodeJS.ProcessEnv, win: Window | undefined): string {
  const envUrl = env.NEXT_PUBLIC_SERVER_URL || env.NEXT_PUBLIC_API_URL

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
  getApiBaseUrlFromEnv(process.env, typeof window !== "undefined" ? window : undefined)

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
