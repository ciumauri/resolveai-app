"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/contexts/auth-context"
import { PageHero } from "@/components/page-hero"
import { PageShell } from "@/components/page-shell"
import { PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS } from "@/lib/page-layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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

  return (
    <PageShell>
      <PageHero title="Admin" description="Operação resolveai-app — financeiro, usuários e saques." />
      <div className={cn("mx-auto space-y-6 py-8", PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS)}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Bruto pago</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-semibold">
              R$ {summary?.total_gross_brl ?? "—"}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Plataforma 10%</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-semibold">
              R$ {summary?.total_platform_fee_brl ?? "—"}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Indicações 10%</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-semibold">
              R$ {summary?.total_referral_fee_brl ?? "—"}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Pedidos pagos</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-semibold">{summary?.paid_orders_count ?? "—"}</CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Saques pendentes / recentes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {withdrawals.length === 0 && (
              <p className="text-sm text-muted-foreground">Nenhum saque.</p>
            )}
            {withdrawals.map((w) => (
              <div
                key={w.id}
                className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-3 last:border-0"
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
                    <Button size="sm" onClick={() => onWithdrawal(w.id, "PAID")}>
                      Marcar pago
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => onWithdrawal(w.id, "REJECTED")}>
                      Rejeitar
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pedidos pagos</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {orders.map((o) => (
              <div key={o.id} className="border-b border-border py-2 last:border-0">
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
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Usuários ({users.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {users.map((u) => (
              <div key={u.id} className="flex justify-between border-b border-border py-2 last:border-0">
                <span>{u.email}</span>
                <span className="text-muted-foreground">
                  {u.role}
                  {u.is_blocked ? " · bloqueado" : ""}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </PageShell>
  )
}
