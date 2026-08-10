/** Formatação e parse de valores em Real (BRL). */

/** Número → "R$ 1.234,56" */
export function formatBrl(value: string | number | null | undefined): string {
  const n = Number(value)
  if (!Number.isFinite(n)) {
    return (0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
  }
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
}

/**
 * Digits-only mask for inputs: cada dígito entra pela direita (centavos).
 * "" → ""; "62" → "R$ 0,62"; "6200" → "R$ 62,00"
 */
export function formatBrlInput(raw: string | number): string {
  if (typeof raw === "number") {
    if (!Number.isFinite(raw) || raw < 0) return ""
    return formatBrl(raw)
  }
  const digits = String(raw || "").replace(/\D/g, "")
  if (!digits) return ""
  const n = Number(digits) / 100
  return formatBrl(n)
}

/** Converte texto "R$ 1.234,56" / "62,00" / "62" → number (NaN se vazio/inválido). */
export function parseBrlInput(raw: string | number | null | undefined): number {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : NaN
  const s = String(raw || "")
    .trim()
    .replace(/\s/g, "")
    .replace(/R\$\s?/i, "")
  if (!s) return NaN

  // Já mascarado (tem vírgula) ou só dígitos da máscara de centavos
  if (s.includes(",")) {
    const cleaned = s.replace(/\./g, "").replace(",", ".")
    const n = Number(cleaned)
    return Number.isFinite(n) ? n : NaN
  }
  // Só dígitos digitados no input mascarado = centavos
  if (/^\d+$/.test(s)) {
    return Number(s) / 100
  }
  const n = Number(s.replace(",", "."))
  return Number.isFinite(n) ? n : NaN
}
