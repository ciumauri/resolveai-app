/** Rótulos legíveis para enums do admin (pedido / ledger / timeline). */

export function requestStatusLabel(status?: string | null) {
  switch ((status || "").toUpperCase()) {
    case "OPEN":
      return "Aberto"
    case "QUOTED":
      return "Com orçamentos"
    case "ACCEPTED":
      return "Aceito"
    case "AWAITING_PAYMENT":
      return "Aguardando pagamento"
    case "PAID":
      return "Pago"
    case "IN_PROGRESS":
      return "Em execução"
    case "DONE":
      return "Concluído"
    case "CANCELED":
    case "CANCELLED":
      return "Cancelado"
    default:
      return status || "—"
  }
}

export function paymentStatusLabel(status?: string | null) {
  switch ((status || "").toUpperCase()) {
    case "PENDING":
      return "Pendente"
    case "PAID":
      return "Pago"
    case "CANCELED":
    case "CANCELLED":
      return "Cancelado"
    case "REFUNDED":
      return "Estornado"
    case "FAILED":
      return "Falhou"
    case "REJECTED":
      return "Recusado"
    default:
      return status || "—"
  }
}

/** Status de solicitação de saque PIX. */
export function withdrawalStatusLabel(status?: string | null) {
  switch ((status || "").toUpperCase()) {
    case "PENDING":
      return "Pendente"
    case "APPROVED":
      return "Aprovado"
    case "PAID":
      return "Pago"
    case "REJECTED":
      return "Recusado"
    case "CANCELED":
    case "CANCELLED":
      return "Cancelado"
    default:
      return status || "—"
  }
}

export function pspProviderLabel(provider?: string | null) {
  const p = (provider || "").trim().toLowerCase()
  if (!p) return ""
  switch (p) {
    case "manual":
      return "Manual"
    case "mercadopago":
    case "mercado_pago":
    case "mp":
      return "Mercado Pago"
    case "stripe":
      return "Stripe"
    case "pix":
      return "PIX"
    default:
      return provider || ""
  }
}

export function paymentStatusDisplay(status?: string | null, psp?: string | null) {
  const base = paymentStatusLabel(status)
  const provider = pspProviderLabel(psp)
  return provider ? `${base} · ${provider}` : base
}

export function walletReasonLabel(reason?: string | null) {
  switch ((reason || "").toUpperCase()) {
    case "PROVIDER_EARNING_HOLD":
      return "Repasse prestador (retido)"
    case "MANAGER_COMMISSION_HOLD":
      return "Comissão gerente (retida)"
    case "REFERRER_COMMISSION_HOLD":
      return "Comissão indicador (retida)"
    case "PROVIDER_EARNING":
      return "Repasse prestador"
    case "MANAGER_COMMISSION":
      return "Comissão gerente"
    case "REFERRER_COMMISSION":
      return "Comissão indicador"
    case "PLATFORM_FEE":
      return "Taxa da plataforma"
    case "DISPUTE_SPLIT_VOID":
      return "Estorno por chamado"
    case "DISPUTE_HOLD":
      return "Retenção por chamado"
    case "WITHDRAWAL":
    case "WITHDRAWAL_PIX":
    case "WITHDRAWAL_PENDING":
      return "Saque PIX (solicitado)"
    case "WITHDRAWAL_PAID":
      return "Saque PIX (pago)"
    case "WITHDRAWAL_REJECTED":
    case "WITHDRAWAL_REVERSAL":
      return "Estorno de saque"
    default:
      return reason || "—"
  }
}

export function walletTypeLabel(type?: string | null) {
  switch ((type || "").toUpperCase()) {
    case "CREDIT":
      return "Crédito"
    case "DEBIT":
      return "Débito"
    default:
      return type || "—"
  }
}

/** Status genérico na timeline (ACCEPTED, PAID, RESOLVED…). */
export function timelineStatusLabel(status?: string | null) {
  if (!status) return ""
  const fromRequest = requestStatusLabel(status)
  if (fromRequest !== status) return fromRequest
  switch (status.toUpperCase()) {
    case "RESOLVED":
      return "Resolvido"
    case "OPEN":
      return "Aberto"
    case "CLOSED":
      return "Fechado"
    default:
      return status
  }
}
