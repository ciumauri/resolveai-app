"use client"

import { useEffect, useState } from "react"
import { PanelSurface, PanelTopBar, brl } from "@/components/panel-shell"
import { adminListOrders } from "@/lib/api/services"
import { toast } from "@/lib/utils/toast"

export default function AdminPedidosPage() {
  const [items, setItems] = useState<Awaited<ReturnType<typeof adminListOrders>>["items"]>([])
  const [total, setTotal] = useState(0)

  useEffect(() => {
    adminListOrders()
      .then((r) => {
        setItems(r.items)
        setTotal(r.total)
      })
      .catch((e) => toast.error("Erro", { description: e.message }))
  }, [])

  return (
    <>
      <PanelTopBar
        title="Pedidos"
        subtitle={`${total} pagos · split 10 / 10 / 80`}
      />

      <PanelSurface className="overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[#F7F3EC]/80 text-left text-[10px] font-bold uppercase tracking-[0.12em] text-[#8A827A]">
            <tr>
              <th className="px-5 py-3.5">Contratante</th>
              <th className="px-5 py-3.5">Prestador</th>
              <th className="px-5 py-3.5">Bruto</th>
              <th className="px-5 py-3.5">Plataforma</th>
              <th className="px-5 py-3.5">Indicação</th>
              <th className="px-5 py-3.5">Líquido</th>
              <th className="px-5 py-3.5">Pago em</th>
            </tr>
          </thead>
          <tbody>
            {items.map((o) => (
              <tr key={o.id} className="border-t border-[#E0D9CD]">
                <td className="px-5 py-4 font-medium">{o.contratante_email || "—"}</td>
                <td className="px-5 py-4">{o.prestador_email || "—"}</td>
                <td className="px-5 py-4 font-semibold tabular-nums">{brl(o.gross_amount)}</td>
                <td className="px-5 py-4 tabular-nums text-[#8A827A]">{brl(o.platform_fee)}</td>
                <td className="px-5 py-4 tabular-nums text-[#8A827A]">{brl(o.referral_fee)}</td>
                <td className="px-5 py-4 font-semibold tabular-nums text-forest">
                  {brl(o.provider_net)}
                </td>
                <td className="px-5 py-4 text-[#8A827A]">
                  {o.paid_at ? new Date(o.paid_at).toLocaleString("pt-BR") : "—"}
                  {o.psp_provider ? (
                    <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-wide">
                      {o.psp_provider}
                    </span>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-[#8A827A]">
            Nenhum pedido pago ainda.
          </p>
        )}
      </PanelSurface>
    </>
  )
}
