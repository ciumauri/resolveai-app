"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import {
  PanelSurface,
  PanelTopBar,
  StatusPill,
  brl,
} from "@/components/panel-shell"
import {
  adminFinanceSummary,
  adminGetMercadoPago,
  adminGetStripe,
  adminListWithdrawals,
} from "@/lib/api/services"
import { recentMonthOptions } from "@/lib/csv"
import { toast } from "@/lib/utils/toast"

function FunnelRow({
  label,
  value,
  max,
  tone = "brand",
}: {
  label: string
  value: number
  max: number
  tone?: "brand" | "forest"
}) {
  const pct = max > 0 ? Math.max(8, Math.round((value / max) * 100)) : 8
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(48px,1.2fr)_40px] items-center gap-2 py-2.5 sm:grid-cols-[140px_1fr_48px] sm:gap-3">
      <span className="truncate text-sm text-ink/80">{label}</span>
      <div className="h-2.5 overflow-hidden rounded-full bg-[#EDE8E0]">
        <div
          className={tone === "forest" ? "h-full rounded-full bg-forest" : "h-full rounded-full bg-brand"}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-right text-sm font-semibold tabular-nums">
        {value.toLocaleString("pt-BR")}
      </span>
    </div>
  )
}

const MONTHS = recentMonthOptions(12)

export default function AdminDashboardPage() {
  const [year, setYear] = useState(MONTHS[0].year)
  const [month, setMonth] = useState(MONTHS[0].month)
  const [summary, setSummary] = useState<Awaited<ReturnType<typeof adminFinanceSummary>> | null>(
    null
  )
  const [pendingSaques, setPendingSaques] = useState(0)
  const [mpOk, setMpOk] = useState(false)
  const [stripeOk, setStripeOk] = useState(false)

  useEffect(() => {
    Promise.all([
      adminFinanceSummary({ year, month }),
      adminListWithdrawals().catch(() => ({ items: [], total: 0 })),
      adminGetMercadoPago().catch(() => null),
      adminGetStripe().catch(() => null),
    ])
      .then(([s, w, m, st]) => {
        setSummary(s)
        setPendingSaques(
          s.pending_withdrawals_count ??
            w.items.filter((i) => i.status === "PENDING").length
        )
        setMpOk(
          Boolean(
            m &&
              (m.mp_mode === "production"
                ? m.production_access_token_configured
                : m.test_access_token_configured)
          )
        )
        setStripeOk(
          Boolean(
            st &&
              (st.stripe_mode === "live"
                ? st.live_secret_configured
                : st.test_secret_configured)
          )
        )
      })
      .catch((e) => toast.error("Erro", { description: e.message }))
  }, [year, month])

  const funnel = summary?.funnel || {
    published: 0,
    with_quote: 0,
    accepted: 0,
    paid: 0,
    done: 0,
  }
  const funnelMax = Math.max(funnel.published, 1)
  const gross = Number(summary?.total_gross_brl || 0)
  const platform = Number(summary?.total_platform_fee_brl || 0)
  const referral = Number(summary?.total_referral_fee_brl || 0)
  const provider = Number(summary?.total_provider_net_brl || 0)
  const ledgerTotal = platform + referral + provider || 1
  const periodKey = `${year}-${month}`
  const periodLabel =
    MONTHS.find((m) => m.year === year && m.month === month)?.label ||
    `${month}/${year}`

  return (
    <>
      <PanelTopBar
        title={`Operação · ${periodLabel}`}
        actions={
          <>
            <select
              className="h-9 rounded-md border border-[#C5D4BE] bg-white px-2 text-sm capitalize"
              value={periodKey}
              onChange={(e) => {
                const [y, m] = e.target.value.split("-").map(Number)
                setYear(y)
                setMonth(m)
              }}
              aria-label="Mês do dashboard"
            >
              {MONTHS.map((m) => (
                <option key={`${m.year}-${m.month}`} value={`${m.year}-${m.month}`}>
                  {m.label}
                </option>
              ))}
            </select>
            <StatusPill label={mpOk ? "MP · online" : "MP · off"} tone={mpOk ? "ok" : "off"} />
            <StatusPill
              label={stripeOk ? "Stripe · online" : "Stripe · off"}
              tone={stripeOk ? "ok" : "off"}
            />
          </>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 md:gap-3.5 xl:grid-cols-4">
        <div className="rounded-[14px] bg-ink p-[18px] text-cream">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-cream/50">
            GMV do mês
          </p>
          <p className="font-display text-2xl font-black">{brl(gross)}</p>
        </div>
        <div className="rounded-[14px] border border-ink/15 bg-[#FFFFFF] p-[18px]">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#7A8C7C]">
            Receita plataforma
          </p>
          <p className="font-display text-2xl font-black">{brl(platform)}</p>
        </div>
        <div className="rounded-[14px] border border-ink/15 bg-[#FFFFFF] p-[18px]">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#7A8C7C]">
            Serviços concluídos
          </p>
          <p className="font-display text-2xl font-black">
            {(funnel.done || summary?.paid_orders_count || 0).toLocaleString("pt-BR")}
          </p>
        </div>
        <Link
          href="/admin/saques"
          className="rounded-[14px] border-2 border-[#E11D48]/35 bg-[#FFFFFF] p-[18px] transition hover:border-[#E11D48]"
        >
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#7A8C7C]">
            Saques a aprovar
          </p>
          <p className="font-display text-2xl font-black text-[#E11D48]">{pendingSaques}</p>
        </Link>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <PanelSurface className="p-5">
          <h2 className="font-display mb-1 text-lg font-extrabold">Funil do mês</h2>
          <p className="mb-3 text-xs text-[#7A8C7C]">Do pedido publicado ao serviço concluído</p>
          <FunnelRow label="Pedidos publicados" value={funnel.published} max={funnelMax} />
          <FunnelRow label="Com orçamento" value={funnel.with_quote} max={funnelMax} />
          <FunnelRow label="Orçamento aceito" value={funnel.accepted} max={funnelMax} />
          <FunnelRow label="Pago" value={funnel.paid} max={funnelMax} />
          <FunnelRow label="Concluído" value={funnel.done} max={funnelMax} tone="forest" />
        </PanelSurface>

        <PanelSurface className="p-5">
          <h2 className="font-display mb-1 text-lg font-extrabold">Ledger 10 / 10 / 80</h2>
          <p className="mb-4 text-xs text-[#7A8C7C]">Split acumulado dos pedidos pagos</p>
          <div className="mb-5 flex h-3 overflow-hidden rounded-full">
            <div
              className="bg-brand"
              style={{ width: `${(provider / ledgerTotal) * 100}%` }}
              title="Prestadores"
            />
            <div
              className="bg-forest"
              style={{ width: `${(referral / ledgerTotal) * 100}%` }}
              title="Gerentes"
            />
            <div
              className="bg-ink"
              style={{ width: `${(platform / ledgerTotal) * 100}%` }}
              title="Plataforma"
            />
          </div>
          <ul className="space-y-3 text-sm">
            <li className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-brand" />
                Prestadores · wallets
              </span>
              <span className="font-semibold tabular-nums">{brl(provider)}</span>
            </li>
            <li className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-forest" />
                Gerentes · comissões
              </span>
              <span className="font-semibold tabular-nums">{brl(referral)}</span>
            </li>
            <li className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-ink" />
                Plataforma · retido
              </span>
              <span className="font-semibold tabular-nums">{brl(platform)}</span>
            </li>
          </ul>
        </PanelSurface>
      </div>
    </>
  )
}
