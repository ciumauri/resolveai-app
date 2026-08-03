"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/contexts/auth-context"
import { PageShell } from "@/components/page-shell"
import { PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS } from "@/lib/page-layout"
import { getMyInvite, getMyNetwork, getMyReferralCode } from "@/lib/api/services"
import { toast } from "@/lib/utils/toast"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export default function IndicacaoPage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const [code, setCode] = useState("")
  const [inviteUrl, setInviteUrl] = useState("")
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
    Promise.all([getMyReferralCode(), getMyNetwork(), getMyInvite()])
      .then(([r, n, inv]) => {
        setCode(r.code)
        setNetwork(n)
        setInviteUrl(inv.whatsapp_url)
      })
      .catch((e) => toast.error("Erro", { description: e.message }))
  }, [user])

  return (
    <PageShell>
      <div className="panel-ink">
        <div className={cn("mx-auto py-10", PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS)}>
          <p className="text-sm uppercase tracking-[0.18em] text-brand">Gerente</p>
          <h1 className="font-display mt-2 text-3xl font-bold sm:text-4xl">Visão geral</h1>
          <p className="mt-2 max-w-xl text-cream/80">
            Código de indicação, rede e extrato de comissões (10%).
          </p>
        </div>
      </div>
      <div className={cn("mx-auto space-y-6 py-8", PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS)}>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="outline" className="border-ink">
            <Link href="/carteira">Extrato / carteira</Link>
          </Button>
          {inviteUrl && (
            <Button asChild className="bg-forest text-success-foreground hover:bg-forest/90">
              <a href={inviteUrl} target="_blank" rel="noreferrer">
                Convidar no WhatsApp
              </a>
            </Button>
          )}
        </div>

        <section className="resolve-card max-w-md space-y-3 p-6">
          <h2 className="font-display text-lg font-semibold">Seu código</h2>
          <p className="font-display text-4xl tracking-widest text-brand">{code || "…"}</p>
          <Button
            type="button"
            variant="outline"
            className="border-ink"
            onClick={() => {
              if (code) {
                void navigator.clipboard.writeText(code)
                toast.success("Código copiado")
              }
            }}
          >
            Copiar
          </Button>
        </section>

        <section className="resolve-card space-y-3 p-6">
          <h2 className="font-display text-lg font-semibold">
            Indicados ({network?.prestadores_count ?? 0})
          </h2>
          {network?.prestadores.map((p) => (
            <div key={p.id} className="border-b border-ink/15 py-2 text-sm last:border-0">
              {p.email}
            </div>
          ))}
          {!network?.prestadores.length && (
            <p className="text-sm text-muted-foreground">Nenhum prestador indicado ainda.</p>
          )}
        </section>

        <section className="resolve-card space-y-3 p-6">
          <h2 className="font-display text-lg font-semibold">
            Extrato — R$ {network?.total_commission_brl ?? "0.00"}
          </h2>
          {network?.commissions.map((c) => (
            <div
              key={c.order_id}
              className="flex justify-between border-b border-ink/15 py-2 text-sm last:border-0"
            >
              <span>{c.prestador_email || c.order_id}</span>
              <span>
                R$ {Number(c.referral_fee).toFixed(2)} (de {Number(c.gross_amount).toFixed(2)})
              </span>
            </div>
          ))}
          {!network?.commissions.length && (
            <p className="text-sm text-muted-foreground">Nenhuma comissão ainda.</p>
          )}
        </section>
      </div>
    </PageShell>
  )
}
