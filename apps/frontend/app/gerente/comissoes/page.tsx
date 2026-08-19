"use client"

import { useEffect, useMemo, useState } from "react"
import { PanelSurface, PanelTopBar, PanelCompactList, PanelCompactRow, brl, initialsFromEmail } from "@/components/panel-shell"
import { getMyNetwork } from "@/lib/api/services"
import { toast } from "@/lib/utils/toast"

function statusTone(status?: string): { bg: string; fg: string; label: string } {
  if (status === "pendente") {
    return { bg: "#FFF4E5", fg: "#B45309", label: "Pendente" }
  }
  if (status === "ajustado") {
    return { bg: "#FFEDE4", fg: "#C2400F", label: "Ajustado" }
  }
  return { bg: "#E8F5EF", fg: "#146B3F", label: "Creditado" }
}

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
      fee += Number(c.credited_fee ?? c.referral_fee) || 0
    }
    return { gross, fee, pct: gross > 0 ? (fee / gross) * 100 : 10 }
  }, [commissions])

  const pending = Number(network?.total_pending_brl || 0)

  return (
    <>
      <PanelTopBar
        title="Comissões"
        subtitle="Extrato alinhado à carteira — disputa pode ajustar a fatia (mesmo destino do prestador)"
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <PanelSurface className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#7A8C7C]">
            Bruto gerado
          </p>
          <p className="font-display mt-1 text-2xl font-black">{brl(totals.gross)}</p>
        </PanelSurface>
        <PanelSurface className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#7A8C7C]">
            {pending > 0 ? "Pendente" : "Sua fatia"}
          </p>
          <p className="font-display mt-1 text-2xl font-black">
            {pending > 0 ? brl(pending) : `${totals.pct.toFixed(0)}%`}
          </p>
        </PanelSurface>
        <PanelSurface className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#7A8C7C]">
            Creditado
          </p>
          <p className="font-display mt-1 text-2xl font-black text-forest">
            {brl(network?.total_commission_brl)}
          </p>
        </PanelSurface>
      </div>

      <PanelSurface className="overflow-hidden">
        <table className="hidden w-full text-sm lg:table">
          <thead className="bg-[#EFF4EA]/80 text-left text-[10px] font-bold uppercase tracking-[0.12em] text-[#7A8C7C]">
            <tr>
              <th className="px-5 py-3.5">Prestador</th>
              <th className="px-5 py-3.5">Bruto</th>
              <th className="px-5 py-3.5">Sua comissão</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5">Pago em</th>
            </tr>
          </thead>
          <tbody>
            {commissions.map((c) => {
              const tone = statusTone(c.status)
              const expected = Number(c.expected_fee ?? c.referral_fee) || 0
              const shown = Number(c.referral_fee) || 0
              return (
                <tr key={c.order_id} className="border-t border-[#D0DCC8]">
                  <td className="px-5 py-4 font-medium">{c.prestador_email || c.order_id}</td>
                  <td className="px-5 py-4 tabular-nums">
                    {brl(c.gross_amount)}
                    {c.status === "ajustado" &&
                    Number(c.expected_gross || 0) > Number(c.gross_amount || 0) ? (
                      <span className="mt-0.5 block text-[11px] font-normal text-[#7A8C7C] line-through">
                        {brl(c.expected_gross)}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-5 py-4 font-semibold tabular-nums text-forest">
                    {brl(shown)}
                    {c.status === "ajustado" && expected > shown ? (
                      <span className="mt-0.5 block text-[11px] font-normal text-[#7A8C7C] line-through">
                        {brl(expected)}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className="rounded-md px-2 py-0.5 text-[10px] font-bold uppercase"
                      style={{ backgroundColor: tone.bg, color: tone.fg }}
                    >
                      {tone.label}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-[#7A8C7C]">
                    {c.paid_at ? new Date(c.paid_at).toLocaleDateString("pt-BR") : "—"}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>

        <PanelCompactList>
          {commissions.map((c) => {
            const tone = statusTone(c.status)
            const shown = Number(c.referral_fee) || 0
            return (
              <PanelCompactRow
                key={c.order_id}
                avatar={initialsFromEmail(c.prestador_email)}
                title={c.prestador_email || c.order_id}
                meta={`${tone.label} · bruto ${brl(c.gross_amount)}`}
                right={brl(shown)}
                subRight={
                  c.paid_at ? new Date(c.paid_at).toLocaleDateString("pt-BR") : undefined
                }
              />
            )
          })}
        </PanelCompactList>

        {!commissions.length && (
          <p className="px-5 py-10 text-center text-sm text-[#7A8C7C]">Nenhuma comissão ainda.</p>
        )}
      </PanelSurface>
    </>
  )
}
