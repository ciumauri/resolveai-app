"use client"

import { useEffect, useMemo, useState } from "react"
import { PanelSurface, PanelTopBar, brl } from "@/components/panel-shell"
import { getMyNetwork } from "@/lib/api/services"
import { toast } from "@/lib/utils/toast"

export default function GerenteComissoesPage() {
  const [network, setNetwork] = useState<Awaited<ReturnType<typeof getMyNetwork>> | null>(null)

  useEffect(() => {
    getMyNetwork()
      .then(setNetwork)
      .catch((e) => toast.error("Erro", { description: e.message }))
  }, [])

  const commissions = network?.commissions || []
  const totals = useMemo(() => {
    let gross = 0
    let fee = 0
    for (const c of commissions) {
      gross += Number(c.gross_amount) || 0
      fee += Number(c.referral_fee) || 0
    }
    return { gross, fee, pct: gross > 0 ? (fee / gross) * 100 : 10 }
  }, [commissions])

  return (
    <>
      <PanelTopBar
        title="Comissões"
        subtitle="Extrato da fatia de indicação (10% direto ou 5% quando o prestador indica)"
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <PanelSurface className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8A827A]">
            Bruto gerado
          </p>
          <p className="font-display mt-1 text-2xl font-black">{brl(totals.gross)}</p>
        </PanelSurface>
        <PanelSurface className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8A827A]">
            Sua fatia
          </p>
          <p className="font-display mt-1 text-2xl font-black">{totals.pct.toFixed(0)}%</p>
        </PanelSurface>
        <PanelSurface className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8A827A]">
            Creditado
          </p>
          <p className="font-display mt-1 text-2xl font-black text-forest">
            {brl(network?.total_commission_brl)}
          </p>
        </PanelSurface>
      </div>

      <PanelSurface className="overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[#F7F3EC]/80 text-left text-[10px] font-bold uppercase tracking-[0.12em] text-[#8A827A]">
            <tr>
              <th className="px-5 py-3.5">Prestador</th>
              <th className="px-5 py-3.5">Bruto</th>
              <th className="px-5 py-3.5">Sua comissão</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5">Pago em</th>
            </tr>
          </thead>
          <tbody>
            {commissions.map((c) => (
              <tr key={c.order_id} className="border-t border-[#E0D9CD]">
                <td className="px-5 py-4 font-medium">{c.prestador_email || c.order_id}</td>
                <td className="px-5 py-4 tabular-nums">{brl(c.gross_amount)}</td>
                <td className="px-5 py-4 font-semibold tabular-nums text-forest">
                  {brl(c.referral_fee)}
                </td>
                <td className="px-5 py-4">
                  <span className="rounded-md bg-[#E8F5EF] px-2 py-0.5 text-[10px] font-bold uppercase text-forest">
                    {c.status || "creditado"}
                  </span>
                </td>
                <td className="px-5 py-4 text-[#8A827A]">
                  {c.paid_at ? new Date(c.paid_at).toLocaleDateString("pt-BR") : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!commissions.length && (
          <p className="px-5 py-10 text-center text-sm text-[#8A827A]">Nenhuma comissão ainda.</p>
        )}
      </PanelSurface>
    </>
  )
}
