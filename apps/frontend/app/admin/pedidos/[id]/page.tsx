"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { PanelSurface, PanelTopBar, brl } from "@/components/panel-shell"
import { adminGetOrder } from "@/lib/api/services"
import {
  paymentStatusDisplay,
  requestStatusLabel,
  timelineStatusLabel,
  walletReasonLabel,
  walletTypeLabel,
} from "@/lib/admin-labels"
import { toast } from "@/lib/utils/toast"
import { Button } from "@/components/ui/button"

const EVENT_LABEL: Record<string, string> = {
  publicado: "Pedido publicado",
  orcamento: "Orçamento recebido",
  pedido_criado: "Pedido criado",
  pago: "Pagamento confirmado",
  status_pedido: "Status do pedido",
  chamado: "Cliente abriu chamado",
}

export default function AdminPedidoDetailPage() {
  const params = useParams()
  const id = String(params.id || "")
  const [order, setOrder] = useState<Awaited<ReturnType<typeof adminGetOrder>> | null>(null)

  useEffect(() => {
    if (!id) return
    adminGetOrder(id)
      .then(setOrder)
      .catch((e) => toast.error("Erro", { description: e.message }))
  }, [id])

  if (!order) {
    return (
      <>
        <PanelTopBar title="Pedido" subtitle="Carregando…" />
        <PanelSurface className="p-8 text-sm text-[#7A8C7C]">Buscando ledger…</PanelSurface>
      </>
    )
  }

  const { parties, request } = order
  const openDispute = Boolean(order.open_dispute)
  const dispute = order.dispute

  return (
    <>
      <PanelTopBar
        title={`Pedido · ${request?.title || order.id.slice(0, 8)}`}
        subtitle={order.id.slice(0, 8)}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {openDispute ? (
              <span className="rounded-md border border-red-500 bg-red-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-red-700">
                Chamado aberto
              </span>
            ) : null}
            <Button asChild variant="outline" className="border-[#C5D4BE] bg-white">
              <Link href="/admin/pedidos">← Lista</Link>
            </Button>
          </div>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <PanelSurface className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#7A8C7C]">Bruto</p>
          <p className="font-display mt-1 text-xl font-black">{brl(order.gross_amount)}</p>
        </PanelSurface>
        <PanelSurface className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#7A8C7C]">
            Plataforma
          </p>
          <p className="font-display mt-1 text-xl font-black">{brl(order.platform_fee)}</p>
        </PanelSurface>
        <PanelSurface className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#7A8C7C]">
            Gerente / Indicador
          </p>
          <p className="font-display mt-1 text-lg font-black">
            {brl(order.manager_fee)}
            {Number(order.referrer_fee) > 0 ? ` + ${brl(order.referrer_fee)}` : ""}
          </p>
        </PanelSurface>
        <PanelSurface className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#7A8C7C]">
            Prestador
          </p>
          <p className="font-display mt-1 text-xl font-black text-forest">
            {brl(order.provider_net)}
          </p>
        </PanelSurface>
      </div>

      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        <PanelSurface className="p-5">
          <h2 className="font-display text-lg font-extrabold">Partes</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-[#7A8C7C]">Contratante</dt>
              <dd className="font-medium">{parties.contratante?.email || "—"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#7A8C7C]">Prestador</dt>
              <dd className="font-medium">{parties.prestador?.email || "—"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#7A8C7C]">Gerente da cidade</dt>
              <dd className="font-medium">{parties.city_manager?.email || "—"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#7A8C7C]">Indicador (código)</dt>
              <dd className="font-medium">{parties.referrer?.email || "—"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#7A8C7C]">Pagamento</dt>
              <dd className="font-medium">
                {paymentStatusDisplay(order.payment_status, order.psp_provider)}
              </dd>
            </div>
          </dl>
          {request ? (
            <div className="mt-4 border-t border-[#D0DCC8] pt-4 text-sm">
              <p className="font-semibold">{request.title || "Solicitação"}</p>
              <p className="mt-1 text-[#7A8C7C]">{requestStatusLabel(request.status)}</p>
              <p className="mt-2 text-ink/80">{request.address_text}</p>
            </div>
          ) : null}
        </PanelSurface>

        <PanelSurface className="p-5">
          <h2 className="font-display text-lg font-extrabold">Timeline</h2>
          <ol className="mt-3 space-y-3">
            {order.timeline.map((t, i) => {
              const isChamado = t.event === "chamado"
              return (
                <li key={`${t.event}-${i}`} className="flex gap-3 text-sm">
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      isChamado ? "bg-red-500" : "bg-brand"
                    }`}
                  />
                  <div>
                    <p className={`font-medium ${isChamado ? "text-red-700" : ""}`}>
                      {EVENT_LABEL[t.event] || t.event}
                    </p>
                    <p className="text-xs text-[#7A8C7C]">
                      {[timelineStatusLabel(t.status), t.detail]
                        .filter(Boolean)
                        .join(" · ")}
                      {t.at ? ` · ${new Date(t.at).toLocaleString("pt-BR")}` : ""}
                    </p>
                  </div>
                </li>
              )
            })}
            {order.timeline.length === 0 && (
              <li className="text-sm text-[#7A8C7C]">Sem eventos registrados.</li>
            )}
          </ol>
        </PanelSurface>
      </div>

      <PanelSurface className="overflow-hidden">
        <div className="border-b border-[#D0DCC8] px-5 py-3">
          <h2 className="font-display text-base font-extrabold">Lançamentos da carteira</h2>
          {openDispute ? (
            <p className="mt-1 text-xs text-red-700">
              Repasse travado pelo chamado
              {dispute?.held_amount ? ` · ${brl(dispute.held_amount)} retidos` : ""}
            </p>
          ) : null}
        </div>
        <table className="w-full text-sm">
          <thead className="bg-[#EFF4EA]/80 text-left text-[10px] font-bold uppercase tracking-[0.12em] text-[#7A8C7C]">
            <tr>
              <th className="px-5 py-3">Motivo</th>
              <th className="px-5 py-3">Tipo</th>
              <th className="px-5 py-3">Valor</th>
              <th className="px-5 py-3">Quando</th>
            </tr>
          </thead>
          <tbody>
            {order.ledger_transactions.map((t) => {
              const held =
                openDispute &&
                (t.reason?.includes("HOLD") ||
                  t.reason === "PROVIDER_EARNING_HOLD" ||
                  t.reason === "MANAGER_COMMISSION_HOLD")
              return (
                <tr key={t.id} className="border-t border-[#D0DCC8]">
                  <td className="px-5 py-3 text-sm">
                    {walletReasonLabel(t.reason)}
                    {held ? (
                      <span className="mt-1 block text-[10px] font-semibold text-red-600">
                        travado pelo chamado
                      </span>
                    ) : null}
                  </td>
                  <td className="px-5 py-3">{walletTypeLabel(t.type)}</td>
                  <td className="px-5 py-3 font-semibold tabular-nums">{brl(t.amount)}</td>
                  <td className="px-5 py-3 text-[#7A8C7C]">
                    {t.created_at ? new Date(t.created_at).toLocaleString("pt-BR") : "—"}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {order.ledger_transactions.length === 0 && (
          <p className="px-5 py-8 text-center text-sm text-[#7A8C7C]">Sem lançamentos ainda.</p>
        )}
      </PanelSurface>

      {dispute ? (
        <div className="mt-4">
              <Button asChild className="w-full bg-red-600 text-white hover:bg-red-700 sm:w-auto">
            <Link href={`/admin/chamados?dispute=${dispute.id}`}>Ir para o chamado</Link>
          </Button>
        </div>
      ) : null}
    </>
  )
}
