"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { PanelSurface, PanelTopBar, brl, initialsFromEmail } from "@/components/panel-shell"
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
  const series = network?.commission_series || []
  const maxSeries = Math.max(...series.map((s) => Number(s.commission_brl) || 0), 1)
  const monthCommission = series.length ? Number(series[series.length - 1].commission_brl) : 0
  const top = [...(network?.prestadores || [])]
    .sort((a, b) => Number(b.commission_brl || 0) - Number(a.commission_brl || 0))
    .slice(0, 5)

  return (
    <>
      <PanelTopBar
        subtitle="Rede de indicação"
        title={name}
        actions={
          <Link
            href="/gerente/convidar"
            className="rounded-[10px] bg-brand px-4 py-2.5 text-sm font-bold text-ink hover:bg-brand-hover"
          >
            Convidar prestador
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 md:gap-3.5 xl:grid-cols-4">
        <div className="rounded-[14px] bg-ink p-[18px] text-cream">
          <p className="mb-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-brand">
            Comissão do mês
          </p>
          <p className="font-display text-[32px] font-black tracking-tight">{brl(monthCommission)}</p>
          <p className="mt-1.5 text-xs text-cream/65">mês corrente · sua fatia</p>
        </div>
        <PanelSurface className="p-[18px]">
          <p className="mb-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#7A8C7C]">
            Indicados
          </p>
          <p className="font-display text-[32px] font-black tracking-tight">
            {network?.prestadores_count ?? 0}
          </p>
          <p className="mt-1.5 text-xs text-[#7A8C7C]">
            {network?.ativos_count ?? 0} ativos com job pago
          </p>
        </PanelSurface>
        <PanelSurface className="p-[18px]">
          <p className="mb-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#7A8C7C]">
            Comissão total
          </p>
          <p className="font-display text-[32px] font-black tracking-tight">
            {brl(network?.total_commission_brl)}
          </p>
          <p className="mt-1.5 text-xs text-[#7A8C7C]">acumulado na rede</p>
        </PanelSurface>
        <PanelSurface className="p-[18px]">
          <p className="mb-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#7A8C7C]">
            Saldo em carteira
          </p>
          <p className="font-display text-[32px] font-black tracking-tight text-forest">
            {brl(wallet)}
          </p>
          <p className="mt-1.5 text-xs text-[#7A8C7C]">disponível</p>
        </PanelSurface>
      </div>

      <div className="mt-6 grid gap-3.5 lg:grid-cols-[1.5fr_1fr]">
        <PanelSurface className="p-5">
          <h2 className="font-display mb-1 text-lg font-extrabold">Comissão por mês</h2>
          <p className="mb-4 text-xs text-[#7A8C7C]">Últimos 6 meses</p>
          <div className="flex h-40 items-end gap-2">
            {series.map((s) => {
              const v = Number(s.commission_brl) || 0
              const h = Math.max(8, Math.round((v / maxSeries) * 100))
              return (
                <div key={`${s.year}-${s.month}`} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-[10px] font-semibold tabular-nums text-[#7A8C7C]">
                    {v > 0 ? v.toFixed(0) : ""}
                  </span>
                  <div className="flex w-full items-end justify-center" style={{ height: 110 }}>
                    <div
                      className="w-full max-w-[36px] rounded-t-md bg-brand"
                      style={{ height: `${h}%` }}
                      title={brl(v)}
                    />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wide text-[#7A8C7C]">
                    {s.label}
                  </span>
                </div>
              )
            })}
            {series.length === 0 && (
              <p className="text-sm text-[#7A8C7C]">Sem dados de comissão ainda.</p>
            )}
          </div>
        </PanelSurface>

        <PanelSurface className="p-5">
          <h2 className="font-display mb-4 text-lg font-extrabold">Top indicados</h2>
          <div className="space-y-3.5">
            {top.map((p) => (
              <div key={p.id} className="flex items-center gap-3">
                <div className="flex h-[34px] w-[34px] items-center justify-center rounded-[10px] bg-[#D0DCC8] font-display text-xs font-extrabold">
                  {initialsFromEmail(p.email)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{p.email}</p>
                  <p className="text-xs text-[#7A8C7C]">
                    {p.paid_jobs ?? 0} jobs · {brl(p.commission_brl)}
                  </p>
                </div>
              </div>
            ))}
            {!top.length && (
              <p className="text-sm text-[#7A8C7C]">Convide prestadores para começar.</p>
            )}
          </div>
        </PanelSurface>
      </div>
    </>
  )
}
