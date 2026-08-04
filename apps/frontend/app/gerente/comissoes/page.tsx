"use client"

import { useEffect, useState } from "react"
import { PanelTopBar } from "@/components/panel-shell"
import { getMyNetwork } from "@/lib/api/services"
import { toast } from "@/lib/utils/toast"

export default function GerenteComissoesPage() {
  const [network, setNetwork] = useState<Awaited<ReturnType<typeof getMyNetwork>> | null>(null)

  useEffect(() => {
    getMyNetwork()
      .then(setNetwork)
      .catch((e) => toast.error("Erro", { description: e.message }))
  }, [])

  return (
    <>
      <PanelTopBar
        title="Comissões"
        subtitle={`Total R$ ${network?.total_commission_brl ?? "0.00"}`}
      />

      <section className="resolve-card !rounded-[14px] overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[#F7F3EC] text-left text-[11px] font-bold uppercase tracking-wider text-[#8A827A]">
            <tr>
              <th className="px-5 py-3">Prestador</th>
              <th className="px-5 py-3">Bruto</th>
              <th className="px-5 py-3">Sua comissão</th>
              <th className="px-5 py-3">Pago em</th>
            </tr>
          </thead>
          <tbody>
            {(network?.commissions || []).map((c) => (
              <tr key={c.order_id} className="border-t border-[#E0D9CD]">
                <td className="px-5 py-3.5">{c.prestador_email || c.order_id}</td>
                <td className="px-5 py-3.5">R$ {Number(c.gross_amount).toFixed(2)}</td>
                <td className="px-5 py-3.5 font-semibold text-forest">
                  R$ {Number(c.referral_fee).toFixed(2)}
                </td>
                <td className="px-5 py-3.5 text-[#8A827A]">
                  {c.paid_at ? new Date(c.paid_at).toLocaleDateString("pt-BR") : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!network?.commissions.length && (
          <p className="px-5 py-8 text-sm text-[#8A827A]">Nenhuma comissão ainda.</p>
        )}
      </section>
    </>
  )
}
