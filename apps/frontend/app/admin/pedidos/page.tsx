"use client"

import { useEffect, useState } from "react"
import { PanelTopBar } from "@/components/panel-shell"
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
      <PanelTopBar title="Pedidos" subtitle={`${total} pagos`} />

      <section className="resolve-card !rounded-[14px] overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[#F7F3EC] text-left text-[11px] font-bold uppercase tracking-wider text-[#8A827A]">
            <tr>
              <th className="px-5 py-3">Contratante</th>
              <th className="px-5 py-3">Prestador</th>
              <th className="px-5 py-3">Bruto</th>
              <th className="px-5 py-3">Plataforma</th>
              <th className="px-5 py-3">Indicação</th>
              <th className="px-5 py-3">Líquido</th>
              <th className="px-5 py-3">Pago em</th>
            </tr>
          </thead>
          <tbody>
            {items.map((o) => (
              <tr key={o.id} className="border-t border-[#E0D9CD]">
                <td className="px-5 py-3.5 font-medium">{o.contratante_email || "—"}</td>
                <td className="px-5 py-3.5">{o.prestador_email || "—"}</td>
                <td className="px-5 py-3.5 font-semibold">
                  R$ {Number(o.gross_amount).toFixed(2)}
                </td>
                <td className="px-5 py-3.5 text-[#8A827A]">
                  R$ {Number(o.platform_fee).toFixed(2)}
                </td>
                <td className="px-5 py-3.5 text-[#8A827A]">
                  R$ {Number(o.referral_fee).toFixed(2)}
                </td>
                <td className="px-5 py-3.5 text-forest font-medium">
                  R$ {Number(o.provider_net).toFixed(2)}
                </td>
                <td className="px-5 py-3.5 text-[#8A827A]">
                  {o.paid_at ? new Date(o.paid_at).toLocaleString("pt-BR") : "—"}
                  {o.psp_provider ? (
                    <span className="mt-0.5 block text-[10px] uppercase tracking-wide">
                      {o.psp_provider}
                    </span>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length === 0 && (
          <p className="px-5 py-8 text-sm text-[#8A827A]">Nenhum pedido pago ainda.</p>
        )}
      </section>
    </>
  )
}
