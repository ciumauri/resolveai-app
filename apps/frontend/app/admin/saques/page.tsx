"use client"

import { useCallback, useEffect, useState } from "react"
import {
  PanelSurface,
  PanelTopBar,
  RoleBadge,
  brl,
  initialsFromEmail,
} from "@/components/panel-shell"
import { adminListWithdrawals, adminPatchWithdrawal } from "@/lib/api/services"
import { downloadCsv } from "@/lib/csv"
import { toast } from "@/lib/utils/toast"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type Filter = "" | "PENDING" | "PAID" | "REJECTED"

export default function AdminSaquesPage() {
  const [items, setItems] = useState<
    Awaited<ReturnType<typeof adminListWithdrawals>>["items"]
  >([])
  const [total, setTotal] = useState(0)
  const [filter, setFilter] = useState<Filter>("PENDING")
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(() => {
    adminListWithdrawals({
      status: filter || undefined,
      limit: 100,
    })
      .then((w) => {
        setItems(w.items)
        setTotal(w.total)
      })
      .catch((e) => toast.error("Erro", { description: e.message }))
  }, [filter])

  useEffect(() => {
    load()
  }, [load])

  return (
    <>
      <PanelTopBar
        title="Solicitações de saque"
        subtitle="Aprovação manual · transferência PIX pela conta da plataforma"
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ["PENDING", "Pendentes"],
                ["", "Todos"],
                ["PAID", "Pagos"],
                ["REJECTED", "Recusados"],
              ] as const
            ).map(([value, label]) => (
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
                {value === "PENDING" && total > 0 && filter === "PENDING" ? ` · ${total}` : ""}
              </button>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="ml-1 border-[#D4CDC2] bg-white"
              disabled={items.length === 0}
              onClick={() =>
                downloadCsv(
                  `saques-${new Date().toISOString().slice(0, 10)}.csv`,
                  ["id", "email", "papel", "pix", "valor", "ref", "status", "notas", "criado_em"],
                  items.map((w) => [
                    w.id,
                    w.user_email,
                    w.user_role || "",
                    w.pix_key_snapshot,
                    w.amount_brl,
                    w.ref || "",
                    w.status,
                    w.admin_notes || "",
                    w.created_at,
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
              <th className="px-5 py-3.5">Solicitante</th>
              <th className="px-5 py-3.5">Papel</th>
              <th className="px-5 py-3.5">Chave PIX</th>
              <th className="px-5 py-3.5">Valor</th>
              <th className="px-5 py-3.5">Ref</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5">Ação</th>
            </tr>
          </thead>
          <tbody>
            {items.map((w) => (
              <tr key={w.id} className="border-t border-[#E0D9CD]">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E7E2D9] text-xs font-bold text-ink">
                      {initialsFromEmail(w.user_email)}
                    </span>
                    <span className="font-medium">{w.user_email}</span>
                  </div>
                </td>
                <td className="px-5 py-4">
                  <RoleBadge role={w.user_role} />
                </td>
                <td className="px-5 py-4 text-[#8A827A]">{w.pix_key_snapshot || "—"}</td>
                <td className="px-5 py-4 font-semibold tabular-nums">{brl(w.amount_brl)}</td>
                <td className="px-5 py-4 text-xs text-[#8A827A]">{w.ref || "—"}</td>
                <td className="px-5 py-4">
                  <span className="text-xs font-semibold uppercase tracking-wide text-[#8A827A]">
                    {w.status}
                  </span>
                  {w.admin_notes ? (
                    <span className="mt-0.5 block text-[11px] text-[#8A827A]">{w.admin_notes}</span>
                  ) : null}
                </td>
                <td className="px-5 py-4">
                  {w.status === "PENDING" ? (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        className="bg-forest hover:bg-forest/90"
                        disabled={busyId === w.id}
                        onClick={async () => {
                          setBusyId(w.id)
                          try {
                            await adminPatchWithdrawal(w.id, "PAID")
                            toast.success("Saque aprovado")
                            await load()
                          } catch (e) {
                            toast.error("Erro", {
                              description: e instanceof Error ? e.message : "Falha",
                            })
                          } finally {
                            setBusyId(null)
                          }
                        }}
                      >
                        Aprovar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-[#D4CDC2] bg-white"
                        disabled={busyId === w.id}
                        onClick={async () => {
                          const notes = window.prompt("Motivo da recusa (opcional):")
                          if (notes === null) return
                          setBusyId(w.id)
                          try {
                            await adminPatchWithdrawal(
                              w.id,
                              "REJECTED",
                              notes.trim() || undefined
                            )
                            toast.success("Saque recusado")
                            await load()
                          } catch (e) {
                            toast.error("Erro", {
                              description: e instanceof Error ? e.message : "Falha",
                            })
                          } finally {
                            setBusyId(null)
                          }
                        }}
                      >
                        Recusar
                      </Button>
                    </div>
                  ) : (
                    <span className="text-xs text-[#8A827A]">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-[#8A827A]">
            Nenhuma solicitação neste filtro.
          </p>
        )}
      </PanelSurface>
    </>
  )
}
