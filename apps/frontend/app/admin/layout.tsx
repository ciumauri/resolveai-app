"use client"

import { useEffect, useState, type ReactNode } from "react"
import { PanelShell, type NavItem } from "@/components/panel-shell"
import { adminFinanceSummary, adminListDisputes, adminListVerifications } from "@/lib/api/services"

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
  const [pendingKyc, setPendingKyc] = useState(0)

  useEffect(() => {
    adminFinanceSummary()
      .then((s) => setPendingSaques(s.pending_withdrawals_count || 0))
      .catch(() => setPendingSaques(0))
    adminListDisputes({ status: "OPEN", limit: 1 })
      .then((r) => setOpenChamados(r.total || 0))
      .catch(() => setOpenChamados(0))
    adminListVerifications({ status: "PENDING", limit: 1 })
      .then((r) => setPendingKyc(r.pending_count || 0))
      .catch(() => setPendingKyc(0))

    const onKyc = (e: Event) => {
      const detail = (e as CustomEvent<{ count: number }>).detail
      if (typeof detail?.count === "number") setPendingKyc(detail.count)
    }
    window.addEventListener("resolveai:kyc-pending", onKyc)
    return () => window.removeEventListener("resolveai:kyc-pending", onKyc)
  }, [])

  const nav = BASE_NAV.map((item) => {
    if (item.href === "/admin/saques") return { ...item, badge: pendingSaques }
    if (item.href === "/admin/chamados") return { ...item, badge: openChamados }
    if (item.href === "/admin/verificacao") return { ...item, badge: pendingKyc }
    return item
  })

  return (
    <PanelShell role="ADMIN" nav={nav}>
      {children}
    </PanelShell>
  )
}
