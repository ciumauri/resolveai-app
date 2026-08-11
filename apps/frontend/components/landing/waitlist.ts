import { LEAD_BASE_COUNT, LEAD_STORAGE_KEY } from "./constants"
import type { Lead } from "./types"

export function readLeads(): Lead[] {
  if (typeof window === "undefined") return []
  try {
    const raw = localStorage.getItem(LEAD_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Lead[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveLead(lead: Lead): void {
  const existing = readLeads()
  localStorage.setItem(LEAD_STORAGE_KEY, JSON.stringify([...existing, lead]))
}

export function countLeads(): number {
  return LEAD_BASE_COUNT + readLeads().length
}

export function maskWhatsapp(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11)
  if (digits.length <= 2) return digits.length ? `(${digits}` : ""
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 3)} ${digits.slice(3, 7)}-${digits.slice(7)}`
}
