/** Resolveaí mobile tokens — alinhados à landing / web (#F5F8F1 · sage · amarelo) */

export const colors = {
  ink: "#10251A",
  brand: "#F2B705",
  brandDark: "#D4A004",
  brandHover: "#D4A004",
  forest: "#146B3F",
  forestBg: "#E3EFE6",
  error: "#B3261E",
  errorBg: "#FBE8E6",
  sand: "#DBE6D2",
  cream: "#F5F8F1",
  card: "#FFFFFF",
  muted: "#7A8C7C",
  mutedDark: "#43584A",
  border: "#D0DCC8",
  borderStrong: "#C5D4BE",
  white: "#FFFFFF",
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 18,
  pill: 999,
};

export const fonts = {
  display: "Archivo_800ExtraBold",
  displayBlack: "Archivo_900Black",
  body: "InstrumentSans_400Regular",
  bodySemi: "InstrumentSans_600SemiBold",
};

export function brl(value: string | number) {
  const n = Number(value);
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function urgencyLabel(u?: string) {
  const v = (u || "").toUpperCase();
  if (v === "TODAY") return "Hoje";
  if (v === "THIS_WEEK") return "Esta semana";
  return "Sem pressa";
}

/** Status da solicitação — legível para usuário final */
export function requestStatusLabel(status?: string | null) {
  switch ((status || "").toUpperCase()) {
    case "OPEN":
      return "Aberto";
    case "QUOTED":
      return "Com orçamentos";
    case "ACCEPTED":
      return "Aceito";
    case "AWAITING_PAYMENT":
      return "Aguardando pagamento";
    case "PAID":
      return "Pago";
    case "IN_PROGRESS":
      return "Aguardando confirmação";
    case "DONE":
      return "Concluído";
    case "CANCELED":
      return "Cancelado";
    default:
      return status || "—";
  }
}

export function requestStatusTone(
  status?: string | null
): "brand" | "ok" | "hot" | "warn" | "neutral" {
  switch ((status || "").toUpperCase()) {
    case "DONE":
      return "ok";
    case "PAID":
    case "IN_PROGRESS":
      return "brand";
    case "AWAITING_PAYMENT":
    case "QUOTED":
      return "hot";
    case "CANCELED":
      return "warn";
    default:
      return "neutral";
  }
}

/** Status do pagamento do pedido */
export function paymentStatusLabel(status?: string | null) {
  switch ((status || "").toUpperCase()) {
    case "PENDING":
      return "Aguardando pagamento";
    case "PAID":
      return "Pago";
    case "CANCELED":
      return "Cancelado";
    case "REFUNDED":
      return "Estornado";
    default:
      return status || "—";
  }
}

export function paymentStatusTone(
  status?: string | null
): "brand" | "ok" | "hot" | "warn" | "neutral" {
  switch ((status || "").toUpperCase()) {
    case "PAID":
      return "ok";
    case "PENDING":
      return "hot";
    case "CANCELED":
    case "REFUNDED":
      return "warn";
    default:
      return "neutral";
  }
}

/** Status de orçamento */
export function quoteStatusLabel(status?: string | null) {
  switch ((status || "").toUpperCase()) {
    case "PENDING":
      return "Novo";
    case "ACCEPTED":
      return "Aceito";
    case "REJECTED":
      return "Recusado";
    default:
      return status || "—";
  }
}

/** Status de saque */
export function withdrawalStatusLabel(status?: string | null) {
  switch ((status || "").toUpperCase()) {
    case "PENDING":
      return "Pendente";
    case "APPROVED":
      return "Aprovado";
    case "PAID":
      return "Pago";
    case "REJECTED":
      return "Recusado";
    default:
      return status || "—";
  }
}
