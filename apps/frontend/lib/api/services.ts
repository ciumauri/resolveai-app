/**
 * API do marketplace resolveai-app (Fase 2)
 */

import { API_BASE_URL } from "./config"
import { getAccessToken } from "./auth"

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getAccessToken()
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string> | undefined),
  }
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers })
  if (!res.ok) {
    let detail = "Erro na API"
    try {
      const body = await res.json()
      detail = body.detail || detail
      if (Array.isArray(detail)) detail = detail.map((d: { msg?: string }) => d.msg).join(", ")
    } catch {
      /* ignore */
    }
    throw new Error(typeof detail === "string" ? detail : "Erro na API")
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export type City = { id: string; slug: string; name: string; active: boolean }
export type Category = {
  id: string
  slug: string
  name: string
  description?: string | null
  active: boolean
}
export type ServiceRequest = {
  id: string
  contratante_id: string
  city_id: string
  category_id: string
  address_text: string
  description: string
  status: string
  accepted_quote_id?: string | null
  created_at: string
  city_name?: string | null
  category_name?: string | null
}
export type ServiceQuote = {
  id: string
  request_id: string
  prestador_id: string
  amount: string | number
  message?: string | null
  status: string
  created_at: string
  prestador_email?: string | null
}
export type ServiceOrder = {
  id: string
  request_id: string
  quote_id: string
  gross_amount: string | number
  platform_fee: string | number
  referral_fee: string | number
  provider_net: string | number
  payment_status: string
  created_at: string
  paid_at?: string | null
}

export const listCities = () => api<City[]>("/api/cities")
export const listCategories = () => api<Category[]>("/api/categories")
export const createServiceRequest = (body: {
  city_id: string
  category_id: string
  address_text: string
  description: string
}) => api<ServiceRequest>("/api/service-requests", { method: "POST", body: JSON.stringify(body) })
export const listMyRequests = () => api<ServiceRequest[]>("/api/service-requests/mine")
export const listOpenRequests = () => api<ServiceRequest[]>("/api/service-requests/open")
export const getServiceRequest = (id: string) => api<ServiceRequest>(`/api/service-requests/${id}`)
export const createQuote = (requestId: string, body: { amount: number; message?: string }) =>
  api<ServiceQuote>(`/api/service-requests/${requestId}/quotes`, {
    method: "POST",
    body: JSON.stringify(body),
  })
export const listQuotes = (requestId: string) =>
  api<ServiceQuote[]>(`/api/service-requests/${requestId}/quotes`)
export const acceptQuote = (requestId: string, quoteId: string) =>
  api<ServiceOrder>(`/api/service-requests/${requestId}/quotes/${quoteId}/accept`, {
    method: "POST",
  })
export const getOrderForRequest = (requestId: string) =>
  api<ServiceOrder>(`/api/service-requests/${requestId}/order`)
export const getOrder = (orderId: string) => api<ServiceOrder>(`/api/service-orders/${orderId}`)
export const payManual = (orderId: string) =>
  api<ServiceOrder>(`/api/service-orders/${orderId}/pay-manual`, { method: "POST" })
export const getMyReferralCode = () => api<{ code: string; active: boolean }>("/api/me/referral-code")
export const getMyWallet = () =>
  api<{ balance_available: string | number; balance_pending: string | number }>("/api/me/wallet")
