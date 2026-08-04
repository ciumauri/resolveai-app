import type { UserRole } from "@/lib/types"

/** Destino pós-login do painel web (só GERENTE / ADMIN). */
export function panelHomeForRole(role: UserRole | string | undefined): string | null {
  if (role === "ADMIN") return "/admin"
  if (role === "GERENTE") return "/gerente"
  return null
}
