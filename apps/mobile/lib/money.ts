/** Formatação e parse de valores em Real (BRL). */

/** Número → "R$ 1.234,56" */
export function formatBrl(value: string | number | null | undefined): string {
  const n = Number(value);
  if (!Number.isFinite(n)) {
    return (0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/**
 * Máscara de input: cada dígito entra pela direita (centavos).
 * "" → ""; "62" → "R$ 0,62"; "6200" → "R$ 62,00"
 */
export function formatBrlInput(raw: string | number): string {
  if (typeof raw === "number") {
    if (!Number.isFinite(raw) || raw < 0) return "";
    return formatBrl(raw);
  }
  const digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return "";
  return formatBrl(Number(digits) / 100);
}

/** "R$ 1.234,56" / "62,00" → number (NaN se vazio/inválido). */
export function parseBrlInput(raw: string | number | null | undefined): number {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : NaN;
  const s = String(raw || "")
    .trim()
    .replace(/\s/g, "")
    .replace(/R\$\s?/i, "");
  if (!s) return NaN;

  if (s.includes(",")) {
    const cleaned = s.replace(/\./g, "").replace(",", ".");
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : NaN;
  }
  if (/^\d+$/.test(s)) {
    return Number(s) / 100;
  }
  const n = Number(s.replace(",", "."));
  return Number.isFinite(n) ? n : NaN;
}
