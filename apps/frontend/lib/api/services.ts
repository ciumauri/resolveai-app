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
  title?: string | null
  address_text: string
  neighborhood?: string | null
  description: string
  urgency?: string
  status: string
  accepted_quote_id?: string | null
  created_at: string
  city_name?: string | null
  category_name?: string | null
  notified_count?: number
  quotes_count?: number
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
  title?: string
  neighborhood?: string
  urgency?: "TODAY" | "THIS_WEEK" | "FLEX"
}) => api<ServiceRequest>("/api/service-requests", { method: "POST", body: JSON.stringify(body) })
export const listMyRequests = () => api<ServiceRequest[]>("/api/service-requests/mine")
export const listOpenRequests = (params?: {
  urgency?: string
  bairro?: string
  category_id?: string
}) => {
  const q = new URLSearchParams()
  if (params?.urgency) q.set("urgency", params.urgency)
  if (params?.bairro) q.set("bairro", params.bairro)
  if (params?.category_id) q.set("category_id", params.category_id)
  const qs = q.toString()
  return api<ServiceRequest[]>(`/api/service-requests/open${qs ? `?${qs}` : ""}`)
}
export const previewFee = (amount: number) =>
  api<{
    gross: string
    platform_fee: string
    referral_fee: string
    provider_net: string
    platform_fee_percent: string
    referral_fee_percent: string
  }>(`/api/fees/preview?amount=${amount}`)
export const getMyInvite = () =>
  api<{ code: string; message: string; whatsapp_url: string }>("/api/me/invite")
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

export const checkoutPix = (
  orderId: string,
  body: {
    payer_first_name: string
    payer_last_name: string
    payer_document_type: string
    payer_document_number: string
  }
) =>
  api<{
    order_id: string
    payment_id: number | string
    status: string
    qr_code: string
    qr_code_base64: string
  }>(`/api/service-orders/${orderId}/checkout/pix`, {
    method: "POST",
    body: JSON.stringify(body),
  })

export const getMyReferralCode = () => api<{ code: string; active: boolean }>("/api/me/referral-code")
export const getMyWallet = () =>
  api<{ balance_available: string | number; balance_pending: string | number }>("/api/me/wallet")
export const getMyNetwork = () =>
  api<{
    prestadores: Array<{ id: string; email: string; city_id?: string | null; created_at?: string | null }>
    commissions: Array<{
      order_id: string
      prestador_email?: string | null
      referral_fee: string
      gross_amount: string
      paid_at?: string | null
    }>
    total_commission_brl: string
    prestadores_count: number
  }>("/api/me/network")
export const createWithdrawal = (amount: number) =>
  api<{ id: string; amount_brl: string; status: string }>("/api/me/withdrawals", {
    method: "POST",
    body: JSON.stringify({ amount }),
  })
export const listMyWithdrawals = () =>
  api<{
    items: Array<{
      id: string
      amount_brl: string
      status: string
      created_at?: string | null
      processed_at?: string | null
    }>
  }>("/api/me/withdrawals")

// Admin
export const adminFinanceSummary = () =>
  api<{
    total_gross_brl: string
    total_platform_fee_brl: string
    total_referral_fee_brl: string
    total_provider_net_brl: string
    paid_orders_count: number
    platform_fee_percent: number | string
    referral_fee_percent: number | string
  }>("/api/admin/finance/summary")
export const adminListWithdrawals = () =>
  api<{
    items: Array<{
      id: string
      user_email: string
      user_role?: string
      amount_brl: string | number
      pix_key_snapshot: string
      status: string
      created_at: string
    }>
    total: number
  }>("/api/admin/finance/withdrawals")
export const adminPatchWithdrawal = (id: string, status: "PAID" | "REJECTED", admin_notes?: string) =>
  api(`/api/admin/finance/withdrawals/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ status, admin_notes }),
  })
export const adminListUsers = () =>
  api<{
    items: Array<{
      id: string
      email: string
      role: string
      is_blocked: boolean
      created_at: string
    }>
    total: number
  }>("/api/admin/users?limit=100")
export const adminListOrders = () =>
  api<{
    items: Array<{
      id: string
      gross_amount: string
      platform_fee: string
      referral_fee: string
      provider_net: string
      contratante_email?: string
      prestador_email?: string
      paid_at?: string
    }>
    total: number
  }>("/api/admin/finance/orders")
