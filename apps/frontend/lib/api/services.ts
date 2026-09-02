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

export type City = {
  id: string
  slug: string
  name: string
  active: boolean
  manager_user_id?: string | null
  manager_email?: string | null
  prestadores_count?: number
  gerentes_count?: number
  gmv_brl?: string
  period_year?: number
  period_month?: number
}

export type Category = {
  id: string
  slug: string
  name: string
  description?: string | null
  active: boolean
  prestadores_count?: number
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
  quoted_by_me?: boolean
  my_quote_id?: string | null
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
export const updateQuote = (
  requestId: string,
  quoteId: string,
  body: { amount: number; message?: string }
) =>
  api<ServiceQuote>(`/api/service-requests/${requestId}/quotes/${quoteId}`, {
    method: "PATCH",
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
    prestadores: Array<{
      id: string
      email: string
      city_id?: string | null
      created_at?: string | null
      paid_jobs?: number
      commission_brl?: string
      gross_brl?: string
      status?: string
    }>
    commissions: Array<{
      order_id: string
      prestador_id?: string
      prestador_email?: string | null
      referral_fee: string
      expected_fee?: string
      credited_fee?: string
      pending_fee?: string
      manager_fee?: string
      referrer_fee?: string
      gross_amount: string
      expected_gross?: string
      paid_at?: string | null
      status?: string
    }>
    total_commission_brl: string
    total_pending_brl?: string
    prestadores_count: number
    ativos_count?: number
    commission_series?: Array<{
      year: number
      month: number
      label: string
      commission_brl: string
    }>
  }>("/api/me/network")

export const getMyNetworkMember = (userId: string) =>
  api<{
    prestador: {
      id: string
      email: string
      city_id?: string | null
      created_at?: string | null
      paid_jobs?: number
      commission_brl?: string
      gross_brl?: string
      status?: string
    }
    jobs: Array<{
      order_id: string
      prestador_id?: string
      prestador_email?: string | null
      referral_fee: string
      manager_fee?: string
      referrer_fee?: string
      gross_amount: string
      paid_at?: string | null
      status?: string
    }>
    kyc_status: string
    open_dispute: boolean
  }>(`/api/me/network/${userId}`)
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
export const adminFinanceSummary = (params?: { year?: number; month?: number }) => {
  const q = new URLSearchParams()
  if (params?.year) q.set("year", String(params.year))
  if (params?.month) q.set("month", String(params.month))
  const qs = q.toString()
  return api<{
    total_gross_brl: string
    total_platform_fee_brl: string
    total_referral_fee_brl: string
    total_provider_net_brl: string
    paid_orders_count: number
    platform_fee_percent: number | string
    referral_fee_percent: number | string
    pending_withdrawals_count?: number
    period_year?: number
    period_month?: number
    timezone?: string
    funnel?: {
      published: number
      with_quote: number
      accepted: number
      paid: number
      done: number
    }
  }>(`/api/admin/finance/summary${qs ? `?${qs}` : ""}`)
}
export const adminListWithdrawals = (params?: {
  status?: string
  skip?: number
  limit?: number
}) => {
  const q = new URLSearchParams()
  if (params?.status) q.set("status", params.status)
  if (params?.skip != null) q.set("skip", String(params.skip))
  if (params?.limit != null) q.set("limit", String(params.limit))
  const qs = q.toString()
  return api<{
    items: Array<{
      id: string
      user_email: string
      user_role?: string
      amount_brl: string | number
      pix_key_snapshot: string
      status: string
      admin_notes?: string | null
      ref?: string
      created_at: string
    }>
    total: number
  }>(`/api/admin/finance/withdrawals${qs ? `?${qs}` : ""}`)
}
export const adminPatchWithdrawal = (
  id: string,
  status: "APPROVED" | "PAID" | "REJECTED",
  admin_notes?: string
) =>
  api(`/api/admin/finance/withdrawals/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ status, admin_notes }),
  })
export type AdminUser = {
  id: string
  email: string
  role: string
  slug?: string | null
  is_blocked: boolean
  block_reason?: string | null
  created_at: string
  referral_code?: string | null
  city_id?: string | null
}

export const adminListUsers = (params?: { role?: string; search_email?: string }) => {
  const q = new URLSearchParams({ limit: "100" })
  if (params?.role) q.set("role", params.role)
  if (params?.search_email) q.set("search_email", params.search_email)
  return api<{ items: AdminUser[]; total: number }>(`/api/admin/users?${q}`)
}
export const adminPatchUser = (
  id: string,
  body: { is_blocked?: boolean; block_reason?: string | null }
) => api<AdminUser>(`/api/admin/users/${id}`, { method: "PATCH", body: JSON.stringify(body) })
export const adminCreateGerente = (body: { email: string; password: string; city_id?: string }) =>
  api<AdminUser>("/api/admin/gerentes", { method: "POST", body: JSON.stringify(body) })
export const adminPromoteGerente = (id: string) =>
  api<AdminUser>(`/api/admin/users/${id}/promote-gerente`, { method: "POST" })
export const adminRegenerateReferralCode = (id: string) =>
  api<AdminUser>(`/api/admin/users/${id}/regenerate-referral-code`, { method: "POST" })
export const adminResetUserPassword = (id: string) =>
  api<{
    message: string
    email: string
    temporary_password: string
    must_change_password: boolean
  }>(`/api/admin/users/${id}/reset-password`, {
    method: "POST",
    body: JSON.stringify({}),
  })
export const adminListOrders = () =>
  api<{
    items: Array<{
      id: string
      request_id?: string
      gross_amount: string
      platform_fee: string
      referral_fee: string
      manager_fee?: string
      referrer_fee?: string
      provider_net: string
      contratante_email?: string
      prestador_email?: string
      city_manager_email?: string | null
      referrer_email?: string | null
      paid_at?: string
      psp_provider?: string | null
    }>
    total: number
  }>("/api/admin/finance/orders")

export const adminGetOrder = (id: string) =>
  api<{
    id: string
    request_id: string
    gross_amount: string
    platform_fee: string
    referral_fee: string
    manager_fee: string
    referrer_fee: string
    provider_net: string
    payment_status: string
    psp_provider?: string | null
    open_dispute?: boolean
    dispute?: {
      id: string
      status: string
      reason: string
      held_amount: string
      resolution?: string | null
    } | null
    created_at?: string | null
    paid_at?: string | null
    request?: {
      id?: string | null
      title?: string | null
      status?: string | null
      address_text?: string | null
      neighborhood?: string | null
      description?: string | null
    } | null
    parties: {
      contratante?: { id: string; email: string } | null
      prestador?: { id: string; email: string } | null
      city_manager?: { id: string; email: string } | null
      referrer?: { id: string; email: string } | null
    }
    quotes: Array<{
      id: string
      prestador_id: string
      amount: string
      status: string
      created_at?: string | null
    }>
    ledger_transactions: Array<{
      id: string
      amount: string
      type: string
      reason: string
      created_at?: string | null
    }>
    timeline: Array<{
      at?: string | null
      event: string
      status?: string
      detail?: string
    }>
  }>(`/api/admin/finance/orders/${id}`)

export type AdminDispute = {
  id: string
  service_order_id: string
  request_id: string
  reason: string
  client_message?: string | null
  provider_message?: string | null
  held_amount: string
  status: string
  resolution?: string | null
  admin_notes?: string | null
  deadline_at?: string | null
  created_at?: string | null
  resolved_at?: string | null
  contratante_email?: string | null
  prestador_email?: string | null
  gross_amount?: string | null
  order_ref?: string | null
}

export const adminListDisputes = (params?: { status?: string; limit?: number }) => {
  const q = new URLSearchParams()
  if (params?.status) q.set("status", params.status)
  if (params?.limit) q.set("limit", String(params.limit))
  const qs = q.toString()
  return api<{
    items: AdminDispute[]
    total: number
    held_open: string
  }>(`/api/admin/disputes${qs ? `?${qs}` : ""}`)
}

export const adminResolveDispute = (
  id: string,
  body: {
    resolution: "RELEASE_FULL" | "SPLIT" | "REFUND"
    admin_notes?: string
    provider_message?: string
  }
) =>
  api<AdminDispute>(`/api/admin/disputes/${id}/resolve`, {
    method: "POST",
    body: JSON.stringify(body),
  })

export type AdminVerification = {
  id: string
  email: string
  full_name?: string | null
  cpf?: string | null
  birth_date?: string | null
  verification_status: string
  verification_doc_front: boolean
  verification_doc_back: boolean
  verification_selfie: boolean
  verification_doc_front_url?: string | null
  verification_doc_back_url?: string | null
  verification_selfie_url?: string | null
  verification_submitted_at?: string | null
  verification_reviewed_at?: string | null
  verification_admin_notes?: string | null
  verification_reject_reason?: string | null
  city_id?: string | null
  city_name?: string | null
  created_at?: string | null
  payout_pix_key?: string | null
  payout_pix_key_type?: string | null
  payout_account_holder?: string | null
  referred_by_email?: string | null
  referred_by_name?: string | null
  referral_code?: string | null
}

export const adminListVerifications = (params?: {
  status?: string
  limit?: number
  oldest_first?: boolean
}) => {
  const q = new URLSearchParams()
  if (params?.status) q.set("status", params.status)
  if (params?.limit) q.set("limit", String(params.limit))
  if (params?.oldest_first === false) q.set("oldest_first", "false")
  const qs = q.toString()
  return api<{
    items: AdminVerification[]
    total: number
    pending_count: number
    oldest_pending_at?: string | null
  }>(`/api/admin/verifications${qs ? `?${qs}` : ""}`)
}

export const adminApproveVerification = (userId: string, body?: { admin_notes?: string }) =>
  api<AdminVerification>(`/api/admin/verifications/${userId}/approve`, {
    method: "POST",
    body: JSON.stringify(body || {}),
  })

export const adminRejectVerification = (
  userId: string,
  body: { reason: string; admin_notes?: string }
) =>
  api<AdminVerification>(`/api/admin/verifications/${userId}/reject`, {
    method: "POST",
    body: JSON.stringify(body),
  })

export const adminListRequests = (params?: { status?: string; limit?: number }) => {
  const q = new URLSearchParams()
  if (params?.status) q.set("status", params.status)
  if (params?.limit) q.set("limit", String(params.limit))
  const qs = q.toString()
  return api<{
    items: Array<{
      id: string
      title?: string | null
      description: string
      status: string
      urgency: string
      neighborhood?: string | null
      address_text: string
      city_name?: string | null
      category_name?: string | null
      contratante_email?: string | null
      quotes_count: number
      notified_count: number
      created_at?: string | null
    }>
    total: number
  }>(`/api/admin/finance/requests${qs ? `?${qs}` : ""}`)
}

export const adminListCities = (params?: { year?: number; month?: number }) => {
  const q = new URLSearchParams()
  if (params?.year) q.set("year", String(params.year))
  if (params?.month) q.set("month", String(params.month))
  const qs = q.toString()
  return api<City[]>(`/api/admin/cities${qs ? `?${qs}` : ""}`)
}
export const adminCreateCity = (body: { name: string; slug?: string; active?: boolean }) =>
  api<City>("/api/admin/cities", { method: "POST", body: JSON.stringify(body) })
export const adminPatchCity = (
  id: string,
  body: {
    name?: string
    active?: boolean
    manager_user_id?: string | null
    clear_manager?: boolean
  }
) => api<City>(`/api/admin/cities/${id}`, { method: "PATCH", body: JSON.stringify(body) })

export const adminListCategories = () => api<Category[]>("/api/admin/categories")
export const adminCreateCategory = (body: {
  name: string
  slug?: string
  description?: string
  active?: boolean
}) => api<Category>("/api/admin/categories", { method: "POST", body: JSON.stringify(body) })
export const adminPatchCategory = (
  id: string,
  body: { name?: string; description?: string | null; active?: boolean }
) => api<Category>(`/api/admin/categories/${id}`, { method: "PATCH", body: JSON.stringify(body) })

export const adminGetStripe = () =>
  api<{
    stripe_mode: string
    stripe_live_publishable_key?: string | null
    stripe_test_publishable_key?: string | null
    live_secret_configured: boolean
    test_secret_configured: boolean
  }>("/api/admin/stripe/settings")
export const adminPutStripe = (body: Record<string, unknown>) =>
  api("/api/admin/stripe/settings", { method: "PUT", body: JSON.stringify(body) })

export const adminGetMercadoPago = () =>
  api<{
    mp_mode: string
    production_public_key?: string | null
    test_public_key?: string | null
    production_access_token_configured: boolean
    test_access_token_configured: boolean
  }>("/api/admin/mercado-pago/settings")
export const adminPutMercadoPago = (body: Record<string, unknown>) =>
  api("/api/admin/mercado-pago/settings", { method: "PUT", body: JSON.stringify(body) })

export const adminGetPaymentRouting = () =>
  api<{ pix_provider: string; card_provider: string }>("/api/admin/payment-routing")
export const adminPutPaymentRouting = (body: {
  pix_provider?: string
  card_provider?: string
}) => api("/api/admin/payment-routing", { method: "PUT", body: JSON.stringify(body) })

export const adminGetLedgerSettings = () =>
  api<{
    platform_fee_percent: number | string
    referral_fee_percent: number | string
    manager_fee_percent: number | string
    referrer_fee_percent: number | string
    provider_net_percent: number | string
  }>("/api/admin/ledger-settings")
export const adminPutLedgerSettings = (body: {
  platform_fee_percent?: number
  manager_fee_percent?: number
  referrer_fee_percent?: number
  provider_net_percent?: number
  referral_fee_percent?: number
}) =>
  api<{
    platform_fee_percent: number | string
    referral_fee_percent: number | string
    manager_fee_percent: number | string
    referrer_fee_percent: number | string
    provider_net_percent: number | string
  }>("/api/admin/ledger-settings", { method: "PUT", body: JSON.stringify(body) })

export const adminGetPrestadorCategories = (userId: string) =>
  api<string[]>(`/api/admin/users/${userId}/categories`)
export const adminPutPrestadorCategories = (userId: string, category_ids: string[]) =>
  api<string[]>(`/api/admin/users/${userId}/categories`, {
    method: "PUT",
    body: JSON.stringify({ category_ids }),
  })

export const adminListWebhooks = (params?: { skip?: number; limit?: number }) => {
  const q = new URLSearchParams()
  if (params?.skip != null) q.set("skip", String(params.skip))
  if (params?.limit != null) q.set("limit", String(params.limit))
  const qs = q.toString()
  return api<{
    items: Array<{
      id: string
      provider: string
      topic: string | null
      external_id: string | null
      status: string
      detail: string | null
      http_status: number | null
      payload_preview: string | null
      created_at: string | null
    }>
    total: number
  }>(`/api/admin/webhooks${qs ? `?${qs}` : ""}`)
}
