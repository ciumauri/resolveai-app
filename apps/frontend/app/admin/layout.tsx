"use client"

import { useEffect, useState, type ReactNode } from "react"
import { PanelShell, type NavItem } from "@/components/panel-shell"
import { adminFinanceSummary, adminListDisputes } from "@/lib/api/services"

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
  const [openChamados, setOpenChamados] = useState(0)

  useEffect(() => {
    adminFinanceSummary()
      .then((s) => setPendingSaques(s.pending_withdrawals_count || 0))
      .catch(() => setPendingSaques(0))
    adminListDisputes({ status: "OPEN", limit: 1 })
      .then((r) => setOpenChamados(r.total || 0))
      .catch(() => setOpenChamados(0))
  }, [])

  const nav = BASE_NAV.map((item) => {
    if (item.href === "/admin/saques") return { ...item, badge: pendingSaques }
    if (item.href === "/admin/chamados") return { ...item, badge: openChamados }
    return item
  })

  return (
    <PanelShell role="ADMIN" nav={nav}>
      {children}
    </PanelShell>
  )
}
