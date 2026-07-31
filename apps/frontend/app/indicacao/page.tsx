"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/contexts/auth-context"
import { PageHero } from "@/components/page-hero"
import { PageShell } from "@/components/page-shell"
import { PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS } from "@/lib/page-layout"
import { getMyNetwork, getMyReferralCode } from "@/lib/api/services"
import { toast } from "@/lib/utils/toast"
import { cn } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export default function IndicacaoPage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const [code, setCode] = useState("")
  const [network, setNetwork] = useState<{
    prestadores: Array<{ id: string; email: string }>
    commissions: Array<{
      order_id: string
      prestador_email?: string | null
      referral_fee: string
      gross_amount: string
    }>
    total_commission_brl: string
    prestadores_count: number
  } | null>(null)

  useEffect(() => {
    if (!isLoading && !user) router.push("/login")
    if (!isLoading && user && user.role !== "GERENTE" && user.role !== "ADMIN") {
      router.push("/")
    }
  }, [isLoading, user, router])

  useEffect(() => {
    if (!user) return
    Promise.all([getMyReferralCode(), getMyNetwork()])
      .then(([r, n]) => {
        setCode(r.code)
        setNetwork(n)
      })
      .catch((e) => toast.error("Erro", { description: e.message }))
  }, [user])

  return (
    <PageShell>
      <PageHero
        title="Painel do gerente"
        description="Código de indicação, rede de prestadores e comissões (10%)."
      />
      <div className={cn("mx-auto space-y-6 py-8", PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS)}>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <Link href="/carteira">Ver carteira / saques</Link>
          </Button>
        </div>

        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Seu código</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-3xl font-mono tracking-widest">{code || "…"}</p>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (code) {
                  void navigator.clipboard.writeText(code)
                  toast.success("Código copiado")
                }
              }}
            >
              Copiar
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              Prestadores indicados ({network?.prestadores_count ?? 0})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {network?.prestadores.map((p) => (
              <div key={p.id} className="border-b border-border py-2 last:border-0">
                {p.email}
              </div>
            ))}
            {!network?.prestadores.length && (
              <p className="text-muted-foreground">Nenhum prestador indicado ainda.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              Comissões — total R$ {network?.total_commission_brl ?? "0.00"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {network?.commissions.map((c) => (
              <div key={c.order_id} className="flex justify-between border-b border-border py-2 last:border-0">
                <span>{c.prestador_email || c.order_id}</span>
                <span>
                  R$ {Number(c.referral_fee).toFixed(2)} (de {Number(c.gross_amount).toFixed(2)})
                </span>
              </div>
            ))}
            {!network?.commissions.length && (
              <p className="text-muted-foreground">Nenhuma comissão ainda.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </PageShell>
  )
}
