"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { PanelTopBar } from "@/components/panel-shell"
import { getMyNetwork, getMyWallet } from "@/lib/api/services"
import { toast } from "@/lib/utils/toast"
import { useAuth } from "@/lib/contexts/auth-context"

export default function GerenteHomePage() {
  const { user } = useAuth()
  const [network, setNetwork] = useState<Awaited<ReturnType<typeof getMyNetwork>> | null>(null)
  const [wallet, setWallet] = useState("0")

  useEffect(() => {
    Promise.all([getMyNetwork(), getMyWallet()])
      .then(([n, w]) => {
        setNetwork(n)
        setWallet(Number(w.balance_available).toFixed(2))
      })
      .catch((e) => toast.error("Erro", { description: e.message }))
  }, [])

  const name = user?.email?.split("@")[0] || "Gerente"
  const paidJobs = network?.commissions.length ?? 0

  return (
    <>
      <PanelTopBar
        subtitle="Foz do Iguaçu"
        title={name}
        actions={
          <Link
            href="/gerente/convidar"
            className="rounded-[10px] bg-brand px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-hover"
          >
            Convidar prestador
          </Link>
        }
      />

      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[14px] bg-ink p-[18px] text-cream">
          <p className="mb-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-brand">
            Comissão total
          </p>
          <p className="font-display text-[32px] font-black tracking-tight">
            R$ {network?.total_commission_brl ?? "0.00"}
          </p>
          <p className="mt-1.5 text-xs text-cream/65">acumulado na rede</p>
        </div>
        <div className="resolve-card !rounded-[14px] p-[18px]">
          <p className="mb-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8A827A]">
            Prestadores indicados
          </p>
          <p className="font-display text-[32px] font-black tracking-tight">
            {network?.prestadores_count ?? 0}
          </p>
          <p className="mt-1.5 text-xs text-[#8A827A]">na sua rede</p>
        </div>
        <div className="resolve-card !rounded-[14px] p-[18px]">
          <p className="mb-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8A827A]">
            Serviços pagos
          </p>
          <p className="font-display text-[32px] font-black tracking-tight">{paidJobs}</p>
          <p className="mt-1.5 text-xs text-[#8A827A]">comissões geradas</p>
        </div>
        <div className="resolve-card !rounded-[14px] p-[18px]">
          <p className="mb-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8A827A]">
            Saldo em carteira
          </p>
          <p className="font-display text-[32px] font-black tracking-tight text-forest">
            R$ {wallet}
          </p>
          <p className="mt-1.5 text-xs text-[#8A827A]">disponível</p>
        </div>
      </div>

      <div className="mt-6 grid gap-3.5 lg:grid-cols-[1.5fr_1fr]">
        <section className="resolve-card !rounded-[14px] p-5">
          <h2 className="font-display mb-4 text-lg font-extrabold">Últimas comissões</h2>
          <div className="space-y-3">
            {(network?.commissions || []).slice(0, 6).map((c) => (
              <div
                key={c.order_id}
                className="flex items-center justify-between border-b border-[#E0D9CD] pb-3 last:border-0"
              >
                <div>
                  <p className="text-sm font-semibold">{c.prestador_email || c.order_id}</p>
                  <p className="text-xs text-[#8A827A]">
                    Bruto R$ {Number(c.gross_amount).toFixed(2)}
                  </p>
                </div>
                <p className="font-display text-sm font-extrabold text-forest">
                  R$ {Number(c.referral_fee).toFixed(2)}
                </p>
              </div>
            ))}
            {!network?.commissions.length && (
              <p className="text-sm text-[#8A827A]">Nenhuma comissão ainda.</p>
            )}
          </div>
        </section>

        <section className="resolve-card !rounded-[14px] p-5">
          <h2 className="font-display mb-4 text-lg font-extrabold">Top indicados</h2>
          <div className="space-y-3.5">
            {(network?.prestadores || []).slice(0, 5).map((p) => (
              <div key={p.id} className="flex items-center gap-3">
                <div className="flex h-[34px] w-[34px] items-center justify-center rounded-[10px] bg-[#DCD5C8] font-display text-xs font-extrabold">
                  {p.email.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{p.email}</p>
                  <p className="text-xs text-[#8A827A]">prestador</p>
                </div>
              </div>
            ))}
            {!network?.prestadores.length && (
              <p className="text-sm text-[#8A827A]">Convide prestadores para começar.</p>
            )}
          </div>
        </section>
      </div>
    </>
  )
}
