"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { PanelSurface, PanelTopBar } from "@/components/panel-shell"
import { adminListRequests } from "@/lib/api/services"
import { downloadCsv } from "@/lib/csv"
import { toast } from "@/lib/utils/toast"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type Tab = "abertos" | "resolvidos"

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
  IN_PROGRESS: "Em andamento",
  DONE: "Concluído",
  CANCELED: "Cancelado",
}

const OPEN_STATUSES = new Set([
  "OPEN",
  "QUOTED",
  "ACCEPTED",
  "AWAITING_PAYMENT",
  "PAID",
  "IN_PROGRESS",
])

export default function AdminChamadosPage() {
  const [items, setItems] = useState<Awaited<ReturnType<typeof adminListRequests>>["items"]>([])
  const [total, setTotal] = useState(0)
  const [tab, setTab] = useState<Tab>("abertos")

  const load = useCallback(() => {
    adminListRequests({ limit: 100 })
      .then((r) => {
        setItems(r.items)
        setTotal(r.total)
      })
      .catch((e) => toast.error("Erro", { description: e.message }))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const filtered = useMemo(() => {
    if (tab === "abertos") return items.filter((d) => OPEN_STATUSES.has(d.status))
    return items.filter((d) => d.status === "DONE" || d.status === "CANCELED")
  }, [items, tab])

  const openCount = useMemo(
    () => items.filter((d) => OPEN_STATUSES.has(d.status)).length,
    [items]
  )

  return (
    <>
      <PanelTopBar
        title="Chamados"
        subtitle={`${total} no total · solicitações publicadas pelos contratantes`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTab("abertos")}
              className={cn(
                "rounded-[10px] px-4 py-2.5 text-sm font-bold transition",
                tab === "abertos"
                  ? "bg-ink text-cream"
                  : "border border-[#D4CDC2] bg-white text-[#8A827A]"
              )}
            >
              Abertos · {openCount}
            </button>
            <button
              type="button"
              onClick={() => setTab("resolvidos")}
              className={cn(
                "rounded-[10px] px-4 py-2.5 text-sm font-bold transition",
                tab === "resolvidos"
                  ? "bg-ink text-cream"
                  : "border border-[#D4CDC2] bg-white text-[#8A827A]"
              )}
            >
              Resolvidos
            </button>
            <Button
              variant="outline"
              size="sm"
              className="border-[#D4CDC2] bg-white"
              disabled={filtered.length === 0}
              onClick={() =>
                downloadCsv(
                  `chamados-${new Date().toISOString().slice(0, 10)}.csv`,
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
                  filtered.map((d) => [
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
              <th className="px-5 py-3.5">Chamado</th>
              <th className="px-5 py-3.5">Contratante</th>
              <th className="px-5 py-3.5">Local</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5">Match</th>
              <th className="px-5 py-3.5">Criado em</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((d) => (
              <tr key={d.id} className="border-t border-[#E0D9CD] align-top">
                <td className="px-5 py-4">
                  <p className="font-semibold text-ink">
                    {d.title || d.category_name || "Sem título"}
                  </p>
                  <p className="mt-0.5 text-xs text-[#8A827A]">
                    {d.category_name || "—"} · {URGENCY[d.urgency] || d.urgency}
                  </p>
                  <p className="mt-1 line-clamp-2 max-w-md text-xs text-[#57504A]">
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
                  <p>
                    {d.quotes_count} orçamento{d.quotes_count === 1 ? "" : "s"}
                  </p>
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
        {filtered.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-[#8A827A]">
            Nenhum chamado nesta aba.
          </p>
        )}
      </PanelSurface>
    </>
  )
}
