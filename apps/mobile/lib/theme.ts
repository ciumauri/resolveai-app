/** Resolveaí mobile tokens — alinhados ao design matching híbrido / web */

export const colors = {
  ink: "#16130F",
  brand: "#FF5B22",
  brandDark: "#C2400F",
  brandHover: "#E54E1A",
  forest: "#0E6B4F",
  forestBg: "#E3F1EA",
  error: "#B3261E",
  errorBg: "#FBE8E6",
  sand: "#E7E2D9",
  cream: "#F2EEE7",
  card: "#FBF8F3",
  muted: "#8A827A",
  mutedDark: "#57504A",
  border: "#E0D9CD",
  borderStrong: "#DCD5C8",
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
