"use client"

import { useEffect, useState, type ReactNode } from "react"
import { PanelShell, type NavItem } from "@/components/panel-shell"
import { adminFinanceSummary } from "@/lib/api/services"

const BASE_NAV: NavItem[] = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/pedidos", label: "Pedidos" },
  { href: "/admin/usuarios", label: "Usuários" },
  { href: "/admin/verificacao", label: "Verificação" },
  { href: "/admin/chamados", label: "Chamados" },
  { href: "/admin/saques", label: "Saques" },
  { href: "/admin/cidades", label: "Cidades" },
  { href: "/admin/categorias", label: "Categorias" },
  { href: "/admin/gateways", label: "Gateways" },
]

export default function AdminLayout({ children }: { children: ReactNode }) {
  const [pendingSaques, setPendingSaques] = useState(0)

  useEffect(() => {
    adminFinanceSummary()
      .then((s) => setPendingSaques(s.pending_withdrawals_count || 0))
      .catch(() => setPendingSaques(0))
  }, [])

  const nav = BASE_NAV.map((item) =>
    item.href === "/admin/saques" ? { ...item, badge: pendingSaques } : item
  )

  return (
    <PanelShell role="ADMIN" nav={nav}>
      {children}
    </PanelShell>
  )
}
