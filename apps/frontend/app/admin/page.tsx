"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { PanelTopBar } from "@/components/panel-shell"
import { adminFinanceSummary, adminListOrders, adminListUsers } from "@/lib/api/services"
import { toast } from "@/lib/utils/toast"

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState<Awaited<ReturnType<typeof adminFinanceSummary>> | null>(
    null
  )
  const [usersCount, setUsersCount] = useState(0)
  const [orders, setOrders] = useState<Awaited<ReturnType<typeof adminListOrders>>["items"]>([])

  useEffect(() => {
    Promise.all([adminFinanceSummary(), adminListUsers(), adminListOrders()])
      .then(([s, u, o]) => {
        setSummary(s)
        setUsersCount(u.total)
        setOrders(o.items.slice(0, 8))
      })
      .catch((e) => toast.error("Erro", { description: e.message }))
  }, [])

  return (
    <>
      <PanelTopBar title="Dashboard" subtitle="Operação Resolveaí" />

      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Bruto pago", value: `R$ ${summary?.total_gross_brl ?? "—"}` },
          { label: "Plataforma 10%", value: `R$ ${summary?.total_platform_fee_brl ?? "—"}` },
          { label: "Indicações 10%", value: `R$ ${summary?.total_referral_fee_brl ?? "—"}` },
          { label: "Pedidos pagos", value: String(summary?.paid_orders_count ?? "—") },
        ].map((m) => (
          <div key={m.label} className="resolve-card !rounded-[14px] p-[18px]">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8A827A]">
              {m.label}
            </p>
            <p className="font-display text-2xl font-black">{m.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="resolve-card !rounded-[14px] p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-extrabold">Usuários</h2>
            <Link href="/admin/usuarios" className="text-sm font-semibold text-brand hover:underline">
              Ver todos
            </Link>
          </div>
          <p className="font-display text-3xl font-black">{usersCount}</p>
          <p className="mt-1 text-sm text-[#8A827A]">cadastrados na plataforma</p>
        </section>
        <section className="resolve-card !rounded-[14px] p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-extrabold">Pedidos recentes</h2>
            <Link href="/admin/pedidos" className="text-sm font-semibold text-brand hover:underline">
              Ver todos
            </Link>
          </div>
          {orders.map((o) => (
            <div
              key={o.id}
              className="border-b border-[#E0D9CD] py-2 text-sm last:border-0"
            >
              <p className="font-medium">R$ {Number(o.gross_amount).toFixed(2)}</p>
              <p className="text-xs text-[#8A827A]">
                {o.contratante_email} → {o.prestador_email}
              </p>
            </div>
          ))}
          {orders.length === 0 && <p className="text-sm text-[#8A827A]">Nenhum pedido pago.</p>}
        </section>
      </div>
    </>
  )
}
