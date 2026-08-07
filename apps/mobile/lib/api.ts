import Constants from "expo-constants";

const hostUri =
  Constants.expoConfig?.hostUri ||
  (Constants as { manifest2?: { extra?: { expoGo?: { debuggerHost?: string } } } }).manifest2?.extra
    ?.expoGo?.debuggerHost ||
  "";

function defaultApiUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, "");
  const host = hostUri.split(":")[0];
  if (host && host !== "localhost") return `http://${host}:8000`;
  return "http://localhost:8000";
}

export const API_BASE_URL = defaultApiUrl();

export type User = {
  id: string;
  email: string;
  role: "CONTRATANTE" | "PRESTADOR" | "GERENTE" | "ADMIN";
  slug?: string | null;
  city_id?: string | null;
  must_change_password?: boolean;
  verification_status?: "UNVERIFIED" | "PENDING" | "APPROVED" | "REJECTED" | string;
  full_name?: string | null;
  verification_reject_reason?: string | null;
  payout_pix_key?: string | null;
  payout_pix_key_type?: string | null;
  payout_account_holder?: string | null;
};

export type City = { id: string; slug: string; name: string; active: boolean };
export type Category = {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  active: boolean;
  prestadores_count?: number;
};
export type ServiceRequest = {
  id: string;
  contratante_id: string;
  city_id: string;
  category_id: string;
  title?: string | null;
  address_text: string;
  neighborhood?: string | null;
  description: string;
  urgency?: string;
  status: string;
  created_at: string;
  city_name?: string | null;
  category_name?: string | null;
  notified_count?: number;
  quotes_count?: number;
  photos?: ServiceMedia[];
};

export type ServiceMedia = {
  id: string;
  kind: string;
  url: string;
  content_type?: string | null;
  created_at?: string | null;
};
export type ServiceQuote = {
  id: string;
  request_id: string;
  prestador_id: string;
  amount: string | number;
  message?: string | null;
  status: string;
  prestador_email?: string | null;
  prestador_name?: string | null;
  prestador_rating?: number | null;
  prestador_paid_jobs?: number | null;
};
export type ServiceOrder = {
  id: string;
  request_id: string;
  gross_amount: string | number;
  platform_fee: string | number;
  referral_fee: string | number;
  manager_fee?: string | number;
  referrer_fee?: string | number;
  provider_net: string | number;
  payment_status: string;
  prestador_id?: string;
  contratante_id?: string;
};

let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string> | undefined),
  };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  if (!res.ok) {
    let detail = "Erro na API";
    try {
      const body = await res.json();
      detail = body.detail || detail;
      if (Array.isArray(detail)) detail = detail.map((d: { msg?: string }) => d.msg).join(", ");
    } catch {
      /* ignore */
    }
    throw new Error(typeof detail === "string" ? detail : "Erro na API");
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const login = (email: string, password: string) =>
  api<{ access_token: string; refresh_token: string; user: User }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

export const forgotPassword = (email: string) =>
  api<{ message: string }>("/api/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });

export const changePassword = (current_password: string, new_password: string) =>
  api<{ message: string }>("/api/auth/change-password", {
    method: "POST",
    body: JSON.stringify({ current_password, new_password }),
  });

export const register = (body: {
  email: string;
  password: string;
  full_name?: string;
  role?: string;
  referral_code?: string;
  city_id?: string;
}) =>
  api<User>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(body),
  });

export const me = () => api<User>("/api/auth/me");

export const listCities = () => api<City[]>("/api/cities");
export const listCategories = () => api<Category[]>("/api/categories");

export const createServiceRequest = (body: {
  city_id: string;
  category_id: string;
  address_text: string;
  description: string;
  title?: string;
  neighborhood?: string;
  urgency?: string;
}) =>
  api<ServiceRequest>("/api/service-requests", {
    method: "POST",
    body: JSON.stringify(body),
  });

export async function uploadRequestPhoto(
  requestId: string,
  uri: string,
  kind: "REQUEST" | "BEFORE" | "AFTER" = "REQUEST"
) {
  const form = new FormData();
  const rawName = uri.split("/").pop()?.split("?")[0] || `photo-${Date.now()}.jpg`;
  const safeName = /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(rawName)
    ? rawName.replace(/\.(heic|heif)$/i, ".jpg")
    : `${rawName.replace(/\.[^.]+$/, "") || "photo"}.jpg`;

  if (uri.startsWith("blob:") || uri.startsWith("http")) {
    const blob = await fetch(uri).then((r) => r.blob());
    form.append("file", blob, safeName);
  } else {
    // Android content:// / file:// — tipo fixo JPEG evita rejeição do backend
    form.append(
      "file",
      {
        uri,
        name: safeName,
        type: "image/jpeg",
      } as unknown as Blob
    );
  }

  const headers: Record<string, string> = {};
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const res = await fetch(
    `${API_BASE_URL}/api/service-requests/${requestId}/photos?kind=${kind}`,
    { method: "POST", headers, body: form }
  );
  if (!res.ok) {
    let detail = "Falha no upload";
    try {
      const body = await res.json();
      detail = body.detail || detail;
    } catch {
      /* ignore */
    }
    throw new Error(typeof detail === "string" ? detail : "Falha no upload");
  }
  return res.json() as Promise<ServiceMedia>;
}

export function mediaUrl(url: string) {
  if (!url) return url;
  if (url.startsWith("http")) return url;
  return `${API_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

export const listMyRequests = () => api<ServiceRequest[]>("/api/service-requests/mine");
export const listOpenRequests = (params?: { urgency?: string; bairro?: string }) => {
  const q = new URLSearchParams();
  if (params?.urgency) q.set("urgency", params.urgency);
  if (params?.bairro) q.set("bairro", params.bairro);
  const qs = q.toString();
  return api<ServiceRequest[]>(`/api/service-requests/open${qs ? `?${qs}` : ""}`);
};

export const getServiceRequest = (id: string) => api<ServiceRequest>(`/api/service-requests/${id}`);
export const listQuotes = (id: string) => api<ServiceQuote[]>(`/api/service-requests/${id}/quotes`);
export const createQuote = (id: string, body: { amount: number; message?: string }) =>
  api<ServiceQuote>(`/api/service-requests/${id}/quotes`, {
    method: "POST",
    body: JSON.stringify(body),
  });
export const acceptQuote = (requestId: string, quoteId: string) =>
  api<ServiceOrder>(`/api/service-requests/${requestId}/quotes/${quoteId}/accept`, {
    method: "POST",
  });
export const getOrderForRequest = (id: string) =>
  api<ServiceOrder>(`/api/service-requests/${id}/order`);
export const getOrder = (orderId: string) =>
  api<ServiceOrder>(`/api/service-orders/${orderId}`);
export const payManual = (orderId: string) =>
  api<ServiceOrder>(`/api/service-orders/${orderId}/pay-manual`, { method: "POST" });
export const confirmPix = (orderId: string) =>
  api<ServiceOrder>(`/api/service-orders/${orderId}/confirm-pix`, { method: "POST" });

export const providerMarkComplete = (requestId: string) =>
  api<ServiceRequest>(`/api/service-requests/${requestId}/provider-complete`, { method: "POST" });

export const clientConfirmComplete = (requestId: string) =>
  api<ServiceRequest>(`/api/service-requests/${requestId}/confirm-complete`, { method: "POST" });

export type ServiceReview = {
  id: string;
  service_order_id: string;
  request_id: string;
  reviewer_id: string;
  reviewed_user_id: string;
  rating: number;
  comment?: string | null;
  created_at: string;
  reviewer_email?: string | null;
};

export const createOrderReview = (
  orderId: string,
  body: { rating: number; comment?: string }
) =>
  api<ServiceReview>(`/api/service-orders/${orderId}/reviews`, {
    method: "POST",
    body: JSON.stringify(body),
  });

export const getMyOrderReview = (orderId: string) =>
  api<{ review: ServiceReview | null }>(`/api/service-orders/${orderId}/my-review`);
export const checkoutPix = (
  orderId: string,
  body: {
    payer_first_name: string;
    payer_last_name: string;
    payer_document_type: string;
    payer_document_number: string;
  }
) =>
  api<{
    qr_code: string;
    qr_code_base64: string;
    status: string;
  }>(`/api/service-orders/${orderId}/checkout/pix`, {
    method: "POST",
    body: JSON.stringify(body),
  });

export const previewFee = (amount: number) =>
  api<{
    gross: string;
    platform_fee: string;
    referral_fee: string;
    provider_net: string;
  }>(`/api/fees/preview?amount=${amount}`);

export const getMyWallet = () =>
  api<{ balance_available: string | number; balance_pending: string | number }>("/api/me/wallet");

export const listWalletTransactions = (limit = 50) =>
  api<{
    items: Array<{
      id: string;
      amount: string;
      type: "CREDIT" | "DEBIT" | string;
      reason?: string | null;
      label: string;
      service_order_id?: string | null;
      created_at?: string | null;
    }>;
  }>(`/api/me/wallet/transactions?limit=${limit}`);

export const createWithdrawal = (amount: number) =>
  api<{ id: string; amount_brl: string; status: string }>("/api/me/withdrawals", {
    method: "POST",
    body: JSON.stringify({ amount }),
  });

export const listMyWithdrawals = () =>
  api<{
    items: Array<{ id: string; amount_brl: string; status: string; created_at?: string }>;
  }>("/api/me/withdrawals");

export const getMyInvite = () =>
  api<{ code: string; message: string; whatsapp_url: string }>("/api/me/invite");

export const getMyReferralCode = () =>
  api<{ code: string; active: boolean }>("/api/me/referral-code");

export const getPrestadorProfile = (userId: string) =>
  api<{
    id: string;
    email: string;
    full_name?: string | null;
    slug?: string | null;
    city_name?: string | null;
    paid_jobs: number;
    rating: number;
    rating_count?: number;
    avg_response_hours: number;
    category_ids?: string[];
    verified?: boolean;
  }>(`/api/prestadores/${userId}/profile`);

export const listMyJobs = () =>
  api<{
    items: Array<{
      id: string;
      request_id: string;
      gross_amount: string;
      provider_net: string;
      payment_status: string;
      title?: string | null;
      status?: string | null;
      address_text?: string | null;
      neighborhood?: string | null;
    }>;
  }>("/api/me/service-orders");

export const listMyQuotes = () =>
  api<{
    items: Array<{
      id: string;
      request_id: string;
      amount: string;
      status: string;
      message?: string | null;
      title?: string | null;
      request_status?: string | null;
      neighborhood?: string | null;
      created_at?: string | null;
    }>;
  }>("/api/me/quotes");

export const openOrderDispute = (
  orderId: string,
  body: { reason: string; client_message?: string }
) =>
  api<{
    id: string;
    status: string;
    reason: string;
    held_amount: string;
  }>(`/api/service-orders/${orderId}/disputes`, {
    method: "POST",
    body: JSON.stringify(body),
  });

export const updatePayout = (body: {
  payout_pix_key?: string;
  payout_pix_key_type?: string;
  payout_account_holder?: string;
}) => {
  const raw = (body.payout_pix_key_type || "").trim().toLowerCase();
  const aliases: Record<string, string> = {
    email: "email",
    "e-mail": "email",
    cpf: "cpf",
    cnpj: "cnpj",
    phone: "phone",
    celular: "phone",
    telefone: "phone",
    random: "random",
    aleatoria: "random",
    aleatória: "random",
  };
  const normalizedType = raw ? aliases[raw] : undefined;
  return api<User>("/api/auth/me/payout", {
    method: "PATCH",
    body: JSON.stringify({
      payout_pix_key: body.payout_pix_key,
      payout_account_holder: body.payout_account_holder,
      ...(normalizedType ? { payout_pix_key_type: normalizedType } : {}),
    }),
  });
};

export const submitVerification = (body: {
  full_name: string;
  cpf: string;
  birth_date?: string;
  doc_front: boolean;
  doc_back: boolean;
  selfie: boolean;
}) =>
  api<User>("/api/auth/me/verification", {
    method: "POST",
    body: JSON.stringify(body),
  });

export const setMyCategories = (categoryIds: string[]) =>
  api<string[]>("/api/me/prestador-categories", {
    method: "PUT",
    body: JSON.stringify({ category_ids: categoryIds }),
  });
