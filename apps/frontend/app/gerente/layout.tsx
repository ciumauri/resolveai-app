"use client"

import type { ReactNode } from "react"
import { PanelShell } from "@/components/panel-shell"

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
