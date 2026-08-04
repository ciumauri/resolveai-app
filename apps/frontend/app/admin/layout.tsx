"use client"

import type { ReactNode } from "react"
import { PanelShell } from "@/components/panel-shell"

const NAV = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/usuarios", label: "Usuários" },
  { href: "/admin/pedidos", label: "Pedidos" },
  { href: "/admin/saques", label: "Saques" },
  { href: "/admin/cidades", label: "Cidades" },
  { href: "/admin/categorias", label: "Categorias" },
  { href: "/admin/gateways", label: "Gateways" },
]

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <PanelShell role="ADMIN" nav={NAV}>
      {children}
    </PanelShell>
  )
}
