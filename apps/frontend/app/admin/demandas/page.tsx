"use client"

import { useCallback, useEffect, useState } from "react"
import { PanelSurface, PanelTopBar } from "@/components/panel-shell"
import { adminListRequests } from "@/lib/api/services"
import { downloadCsv } from "@/lib/csv"
import { toast } from "@/lib/utils/toast"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type Filter = "" | "OPEN" | "QUOTED" | "ACCEPTED" | "AWAITING_PAYMENT" | "PAID" | "DONE" | "CANCELED"

const FILTERS: Array<[Filter, string]> = [
  ["", "Todas"],
  ["OPEN", "Abertas"],
  ["QUOTED", "Com orçamento"],
  ["ACCEPTED", "Aceitas"],
  ["AWAITING_PAYMENT", "Aguardando pag."],
  ["PAID", "Pagas"],
  ["DONE", "Concluídas"],
  ["CANCELED", "Canceladas"],
]

const URGENCY: Record<string, string> = {
  TODAY: "Hoje",
  THIS_WEEK: "Esta semana",
  FLEX: "Sem pressa",
}

const STATUS_LABEL: Record<string, string> = {
  OPEN: "Aberto",
  QUOTED: "Com orçamentos",
  ACCEPTED: "Aceito",
  AWAITING_PAYMENT: "Aguardando pagamento",
  PAID: "Pago",
  IN_PROGRESS: "Aguardando confirmação",
  DONE: "Concluído",
  CANCELED: "Cancelado",
}

export default function AdminDemandasPage() {
  const [items, setItems] = useState<Awaited<ReturnType<typeof adminListRequests>>["items"]>([])
  const [total, setTotal] = useState(0)
  const [filter, setFilter] = useState<Filter>("")

  const load = useCallback(() => {
    adminListRequests({
      status: filter || undefined,
      limit: 100,
    })
      .then((r) => {
        setItems(r.items)
        setTotal(r.total)
      })
      .catch((e) => toast.error("Erro", { description: e.message }))
  }, [filter])

  useEffect(() => {
    load()
  }, [load])

  return (
    <>
      <PanelTopBar
        title="Demandas"
        subtitle={`${total} solicitaç${total === 1 ? "ão" : "ões"} · publicadas pelos contratantes`}
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTERS.map(([value, label]) => (
              <button
                key={value || "all"}
                type="button"
                onClick={() => setFilter(value)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-xs font-bold transition",
                  filter === value
                    ? "bg-ink text-cream"
                    : "border border-[#D4CDC2] bg-white text-[#8A827A] hover:text-ink"
                )}
              >
                {label}
              </button>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="ml-1 border-[#D4CDC2] bg-white"
              disabled={items.length === 0}
              onClick={() =>
                downloadCsv(
                  `demandas-${new Date().toISOString().slice(0, 10)}.csv`,
                  [
                    "id",
                    "titulo",
                    "status",
                    "categoria",
                    "cidade",
                    "bairro",
                    "urgencia",
                    "contratante",
                    "orcamentos",
                    "notificados",
                    "criado_em",
                  ],
                  items.map((d) => [
                    d.id,
                    d.title || "",
                    d.status,
                    d.category_name || "",
                    d.city_name || "",
                    d.neighborhood || "",
                    d.urgency,
                    d.contratante_email || "",
                    d.quotes_count,
                    d.notified_count,
                    d.created_at || "",
                  ])
                )
              }
            >
              CSV
            </Button>
          </div>
        }
      />

      <PanelSurface className="overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[#F7F3EC]/80 text-left text-[10px] font-bold uppercase tracking-[0.12em] text-[#8A827A]">
            <tr>
              <th className="px-5 py-3.5">Demanda</th>
              <th className="px-5 py-3.5">Contratante</th>
              <th className="px-5 py-3.5">Local</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5">Match</th>
              <th className="px-5 py-3.5">Criada em</th>
            </tr>
          </thead>
          <tbody>
            {items.map((d) => (
              <tr key={d.id} className="border-t border-[#E0D9CD] align-top">
                <td className="px-5 py-4">
                  <p className="font-semibold text-ink">
                    {d.title || d.category_name || "Sem título"}
                  </p>
                  <p className="mt-0.5 text-xs text-[#8A827A]">
                    {d.category_name || "—"} · {URGENCY[d.urgency] || d.urgency}
                  </p>
                  <p className="mt-1 max-w-md line-clamp-2 text-xs text-[#57504A]">
                    {d.description}
                  </p>
                </td>
                <td className="px-5 py-4 font-medium">{d.contratante_email || "—"}</td>
                <td className="px-5 py-4 text-[#57504A]">
                  <p>{d.city_name || "—"}</p>
                  <p className="text-xs text-[#8A827A]">
                    {[d.neighborhood, d.address_text].filter(Boolean).join(" · ") || "—"}
                  </p>
                </td>
                <td className="px-5 py-4">
                  <span className="inline-flex rounded-full bg-[#F2EEE7] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-ink">
                    {STATUS_LABEL[d.status] || d.status}
                  </span>
                </td>
                <td className="px-5 py-4 tabular-nums text-[#57504A]">
                  <p>{d.quotes_count} orçamento{d.quotes_count === 1 ? "" : "s"}</p>
                  <p className="text-xs text-[#8A827A]">
                    {d.notified_count} notificado{d.notified_count === 1 ? "" : "s"}
                  </p>
                </td>
                <td className="px-5 py-4 text-[#8A827A]">
                  {d.created_at ? new Date(d.created_at).toLocaleString("pt-BR") : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-[#8A827A]">
            Nenhuma demanda neste filtro.
          </p>
        )}
      </PanelSurface>
    </>
  )
}
