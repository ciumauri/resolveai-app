"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/contexts/auth-context"
import { PageShell } from "@/components/page-shell"
import { PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS } from "@/lib/page-layout"
import { Button } from "@/components/ui/button"
import {
  adminFinanceSummary,
  adminListOrders,
  adminListUsers,
  adminListWithdrawals,
  adminPatchWithdrawal,
} from "@/lib/api/services"
import { toast } from "@/lib/utils/toast"
import { cn } from "@/lib/utils"

export default function AdminPage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const [summary, setSummary] = useState<Record<string, string | number> | null>(null)
  const [users, setUsers] = useState<Array<{ id: string; email: string; role: string; is_blocked: boolean }>>([])
  const [orders, setOrders] = useState<
    Array<{
      id: string
      gross_amount: string
      platform_fee: string
      referral_fee: string
      provider_net: string
      contratante_email?: string
      prestador_email?: string
    }>
  >([])
  const [withdrawals, setWithdrawals] = useState<
    Array<{
      id: string
      user_email: string
      amount_brl: string | number
      pix_key_snapshot: string
      status: string
    }>
  >([])
  const [tab, setTab] = useState<"dashboard" | "saques" | "usuarios" | "pedidos">("dashboard")

  const load = async () => {
    const [s, u, o, w] = await Promise.all([
      adminFinanceSummary(),
      adminListUsers(),
      adminListOrders(),
      adminListWithdrawals(),
    ])
    setSummary(s as unknown as Record<string, string | number>)
    setUsers(u.items)
    setOrders(o.items)
    setWithdrawals(w.items)
  }

  useEffect(() => {
    if (!isLoading && (!user || user.role !== "ADMIN")) router.push("/")
  }, [isLoading, user, router])

  useEffect(() => {
    if (user?.role !== "ADMIN") return
    load().catch((e) => toast.error("Erro", { description: e.message }))
  }, [user])

  const onWithdrawal = async (id: string, status: "PAID" | "REJECTED") => {
    try {
      await adminPatchWithdrawal(id, status)
      toast.success(status === "PAID" ? "Saque marcado como pago" : "Saque rejeitado")
      await load()
    } catch (e) {
      toast.error("Erro", { description: e instanceof Error ? e.message : "Falha" })
    }
  }

  const tabs = [
    { id: "dashboard" as const, label: "Dashboard" },
    { id: "saques" as const, label: "Saques" },
    { id: "pedidos" as const, label: "Pedidos" },
    { id: "usuarios" as const, label: "Usuários" },
  ]

  return (
    <PageShell>
      <div className="panel-ink">
        <div className={cn("mx-auto py-10", PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS)}>
          <p className="text-sm uppercase tracking-[0.18em] text-brand">Admin</p>
          <h1 className="font-display mt-2 text-3xl font-bold sm:text-4xl">Operação Resolveaí</h1>
          <p className="mt-2 text-cream/80">Financeiro, saques, cidades e usuários.</p>
          <div className="mt-6 flex flex-wrap gap-2">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm",
                  tab === t.id ? "bg-brand text-brand-foreground" : "bg-white/10 text-cream"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={cn("mx-auto space-y-6 py-8", PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS)}>
        {tab === "dashboard" && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Bruto pago", value: `R$ ${summary?.total_gross_brl ?? "—"}` },
              { label: "Plataforma 10%", value: `R$ ${summary?.total_platform_fee_brl ?? "—"}` },
              { label: "Indicações 10%", value: `R$ ${summary?.total_referral_fee_brl ?? "—"}` },
              { label: "Pedidos pagos", value: String(summary?.paid_orders_count ?? "—") },
            ].map((m) => (
              <div key={m.label} className="resolve-card p-4">
                <p className="text-sm text-muted-foreground">{m.label}</p>
                <p className="font-display mt-1 text-2xl font-semibold">{m.value}</p>
              </div>
            ))}
          </div>
        )}

        {tab === "saques" && (
          <section className="resolve-card space-y-3 p-6">
            <h2 className="font-display text-lg font-semibold">Saques</h2>
            {withdrawals.length === 0 && (
              <p className="text-sm text-muted-foreground">Nenhum saque.</p>
            )}
            {withdrawals.map((w) => (
              <div
                key={w.id}
                className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/15 py-3 last:border-0"
              >
                <div className="text-sm">
                  <p className="font-medium">
                    {w.user_email} — R$ {Number(w.amount_brl).toFixed(2)}
                  </p>
                  <p className="text-muted-foreground">
                    PIX: {w.pix_key_snapshot} · {w.status}
                  </p>
                </div>
                {w.status === "PENDING" && (
                  <div className="flex gap-2">
                    <Button size="sm" className="bg-forest" onClick={() => onWithdrawal(w.id, "PAID")}>
                      Marcar pago
                    </Button>
                    <Button size="sm" variant="outline" className="border-ink" onClick={() => onWithdrawal(w.id, "REJECTED")}>
                      Rejeitar
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </section>
        )}

        {tab === "pedidos" && (
          <section className="resolve-card space-y-2 p-6 text-sm">
            <h2 className="font-display mb-3 text-lg font-semibold">Pedidos pagos</h2>
            {orders.map((o) => (
              <div key={o.id} className="border-b border-ink/15 py-2 last:border-0">
                <p>
                  R$ {Number(o.gross_amount).toFixed(2)} · plat {o.platform_fee} · ind {o.referral_fee} ·
                  prest {o.provider_net}
                </p>
                <p className="text-muted-foreground">
                  {o.contratante_email} → {o.prestador_email}
                </p>
              </div>
            ))}
            {orders.length === 0 && <p className="text-muted-foreground">Nenhum pedido pago.</p>}
          </section>
        )}

        {tab === "usuarios" && (
          <section className="resolve-card space-y-2 p-6 text-sm">
            <h2 className="font-display mb-3 text-lg font-semibold">Usuários ({users.length})</h2>
            {users.map((u) => (
              <div key={u.id} className="flex justify-between border-b border-ink/15 py-2 last:border-0">
                <span>{u.email}</span>
                <span className="text-muted-foreground">
                  {u.role}
                  {u.is_blocked ? " · bloqueado" : ""}
                </span>
              </div>
            ))}
          </section>
        )}
      </div>
    </PageShell>
  )
}
