"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import {
  PanelSurface,
  PanelTopBar,
  brl,
  initialsFromEmail,
} from "@/components/panel-shell"
import { getMyNetworkMember } from "@/lib/api/services"
import { toast } from "@/lib/utils/toast"
import { Button } from "@/components/ui/button"

export default function GerenteIndicadoDetailPage() {
  const params = useParams()
  const id = String(params.id || "")
  const [data, setData] = useState<Awaited<ReturnType<typeof getMyNetworkMember>> | null>(null)

  useEffect(() => {
    if (!id) return
    getMyNetworkMember(id)
      .then(setData)
      .catch((e) => toast.error("Erro", { description: e.message }))
  }, [id])

  if (!data) {
    return (
      <>
        <PanelTopBar title="Indicado" subtitle="Carregando…" />
        <PanelSurface className="p-8 text-sm text-[#8A827A]">Buscando rede…</PanelSurface>
      </>
    )
  }

  const p = data.prestador

  return (
    <>
      <PanelTopBar
        title={p.email}
        subtitle="Detalhe do indicado"
        actions={
          <Button asChild variant="outline" className="border-[#D4CDC2] bg-white">
            <Link href="/gerente/indicados">← Indicados</Link>
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-4">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#E7E2D9] text-lg font-bold">
          {initialsFromEmail(p.email)}
        </span>
        <div>
          <p className="font-display text-xl font-extrabold">{p.email}</p>
          <p className="text-sm text-[#8A827A]">
            {p.status === "ativo" ? "Ativo" : "Indicado"}
            {p.created_at
              ? ` · desde ${new Date(p.created_at).toLocaleDateString("pt-BR")}`
              : ""}
          </p>
        </div>
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <PanelSurface className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8A827A]">
            Jobs pagos
          </p>
          <p className="font-display mt-1 text-2xl font-black">{p.paid_jobs ?? 0}</p>
        </PanelSurface>
        <PanelSurface className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8A827A]">
            Sua comissão
          </p>
          <p className="font-display mt-1 text-2xl font-black text-forest">
            {brl(p.commission_brl)}
          </p>
        </PanelSurface>
        <PanelSurface className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8A827A]">
            Bruto gerado
          </p>
          <p className="font-display mt-1 text-2xl font-black">{brl(p.gross_brl)}</p>
        </PanelSurface>
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <PanelSurface className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8A827A]">
            Verificação (KYC)
          </p>
          <p className="mt-2 text-sm font-medium capitalize text-[#8A827A]">
            {data.kyc_status} · disponível na Fase 4b
          </p>
        </PanelSurface>
        <PanelSurface className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8A827A]">
            Chamados
          </p>
          <p className="mt-2 text-sm font-medium text-[#8A827A]">
            {data.open_dispute ? "Há chamado aberto" : "Nenhum chamado · Fase 4d"}
          </p>
        </PanelSurface>
      </div>

      <PanelSurface className="overflow-hidden">
        <div className="border-b border-[#E0D9CD] px-5 py-3">
          <h2 className="font-display text-base font-extrabold">Serviços com comissão</h2>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-[#F7F3EC]/80 text-left text-[10px] font-bold uppercase tracking-[0.12em] text-[#8A827A]">
            <tr>
              <th className="px-5 py-3.5">Pedido</th>
              <th className="px-5 py-3.5">Bruto</th>
              <th className="px-5 py-3.5">Sua comissão</th>
              <th className="px-5 py-3.5">Pago em</th>
            </tr>
          </thead>
          <tbody>
            {data.jobs.map((j) => (
              <tr key={j.order_id} className="border-t border-[#E0D9CD]">
                <td className="px-5 py-4 font-mono text-xs">{j.order_id.slice(0, 8)}</td>
                <td className="px-5 py-4 tabular-nums">{brl(j.gross_amount)}</td>
                <td className="px-5 py-4 font-semibold tabular-nums text-forest">
                  {brl(j.referral_fee)}
                </td>
                <td className="px-5 py-4 text-[#8A827A]">
                  {j.paid_at ? new Date(j.paid_at).toLocaleDateString("pt-BR") : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.jobs.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-[#8A827A]">
            Ainda sem jobs pagos deste indicado.
          </p>
        )}
      </PanelSurface>
    </>
  )
}
