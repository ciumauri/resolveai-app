"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { PanelSurface, PanelTopBar, PanelCompactList, PanelCompactRow, brl, initialsFromEmail } from "@/components/panel-shell"
import { adminListOrders } from "@/lib/api/services"
import { pspProviderLabel } from "@/lib/admin-labels"
import { downloadCsv } from "@/lib/csv"
import { toast } from "@/lib/utils/toast"
import { Button } from "@/components/ui/button"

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
        subtitle={`${total} pagos · split 10 / (10 ou 5+5) / 80`}
        actions={
          <Button
            variant="outline"
            className="border-[#C5D4BE] bg-white"
            disabled={items.length === 0}
            onClick={() =>
              downloadCsv(
                `pedidos-${new Date().toISOString().slice(0, 10)}.csv`,
                [
                  "id",
                  "contratante",
                  "prestador",
                  "gerente",
                  "indicador",
                  "bruto",
                  "plataforma",
                  "manager_fee",
                  "referrer_fee",
                  "liquido",
                  "pago_em",
                  "psp",
                ],
                items.map((o) => [
                  o.id,
                  o.contratante_email,
                  o.prestador_email,
                  o.city_manager_email || "",
                  o.referrer_email || "",
                  o.gross_amount,
                  o.platform_fee,
                  o.manager_fee || "",
                  o.referrer_fee || "",
                  o.provider_net,
                  o.paid_at || "",
                  o.psp_provider || "",
                ])
              )
            }
          >
            Exportar CSV
          </Button>
        }
      />

      <PanelSurface className="overflow-hidden">
        <table className="hidden w-full text-sm lg:table">
          <thead className="bg-[#EFF4EA]/80 text-left text-[10px] font-bold uppercase tracking-[0.12em] text-[#7A8C7C]">
            <tr>
              <th className="px-5 py-3.5">Contratante</th>
              <th className="px-5 py-3.5">Prestador</th>
              <th className="px-5 py-3.5">Bruto</th>
              <th className="px-5 py-3.5">Gerente</th>
              <th className="px-5 py-3.5">Indicador</th>
              <th className="px-5 py-3.5">Líquido</th>
              <th className="px-5 py-3.5">Pago em</th>
            </tr>
          </thead>
          <tbody>
            {items.map((o) => (
              <tr key={o.id} className="border-t border-[#D0DCC8] hover:bg-[#EFF4EA]/50">
                <td className="px-5 py-4 font-medium">
                  <Link href={`/admin/pedidos/${o.id}`} className="text-ink hover:underline">
                    {o.contratante_email || "—"}
                  </Link>
                </td>
                <td className="px-5 py-4">{o.prestador_email || "—"}</td>
                <td className="px-5 py-4 font-semibold tabular-nums">{brl(o.gross_amount)}</td>
                <td className="px-5 py-4 tabular-nums text-[#7A8C7C]">
                  {brl(o.manager_fee || 0)}
                </td>
                <td className="px-5 py-4 tabular-nums text-[#7A8C7C]">
                  {brl(o.referrer_fee || 0)}
                </td>
                <td className="px-5 py-4 font-semibold tabular-nums text-forest">
                  {brl(o.provider_net)}
                </td>
                <td className="px-5 py-4 text-[#7A8C7C]">
                  {o.paid_at ? new Date(o.paid_at).toLocaleString("pt-BR") : "—"}
                  {o.psp_provider ? (
                    <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-wide">
                      {pspProviderLabel(o.psp_provider)}
                    </span>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <PanelCompactList>
          {items.map((o) => (
            <PanelCompactRow
              key={o.id}
              href={`/admin/pedidos/${o.id}`}
              avatar={initialsFromEmail(o.contratante_email)}
              title={o.contratante_email || "Pedido"}
              meta={`${o.prestador_email || "—"} · líquido ${brl(o.provider_net)}`}
              right={brl(o.gross_amount)}
              subRight={
                o.paid_at ? new Date(o.paid_at).toLocaleDateString("pt-BR") : undefined
              }
            />
          ))}
        </PanelCompactList>

        {items.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-[#7A8C7C]">Nenhum pedido pago.</p>
        )}
      </PanelSurface>
    </>
  )
}
