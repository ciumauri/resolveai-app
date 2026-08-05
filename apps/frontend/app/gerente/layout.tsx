"use client"

import type { ReactNode } from "react"
import { PanelShell } from "@/components/panel-shell"

/** Nav do hi-fi C1–C5: Visão geral · Meus indicados · Comissões · Carteira. Convidar = CTA na home. */
const NAV = [
  { href: "/gerente", label: "Visão geral" },
  { href: "/gerente/indicados", label: "Meus indicados" },
  { href: "/gerente/comissoes", label: "Comissões" },
  { href: "/gerente/carteira", label: "Carteira" },
]

export default function GerenteLayout({ children }: { children: ReactNode }) {
  return (
    <PanelShell role="GERENTE" nav={NAV}>
      {children}
    </PanelShell>
  )
}
