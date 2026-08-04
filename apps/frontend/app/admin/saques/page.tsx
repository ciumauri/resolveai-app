"use client"

import { useEffect, useState } from "react"
import {
  PanelSurface,
  PanelTopBar,
  RoleBadge,
  brl,
  initialsFromEmail,
} from "@/components/panel-shell"
import { adminListWithdrawals, adminPatchWithdrawal } from "@/lib/api/services"
import { toast } from "@/lib/utils/toast"
import { Button } from "@/components/ui/button"

export default function AdminSaquesPage() {
  const [items, setItems] = useState<
    Awaited<ReturnType<typeof adminListWithdrawals>>["items"]
  >([])

  const load = () =>
    adminListWithdrawals()
      .then((w) => setItems(w.items))
      .catch((e) => toast.error("Erro", { description: e.message }))

  useEffect(() => {
    load()
  }, [])

  const pending = items.filter((i) => i.status === "PENDING")
  const rows = pending.length ? pending : items

  return (
    <>
      <PanelTopBar
        title="Solicitações de saque"
        subtitle="Aprovação manual · transferência PIX pela conta da plataforma"
      />

      <PanelSurface className="overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[#F7F3EC]/80 text-left text-[10px] font-bold uppercase tracking-[0.12em] text-[#8A827A]">
            <tr>
              <th className="px-5 py-3.5">Solicitante</th>
              <th className="px-5 py-3.5">Papel</th>
              <th className="px-5 py-3.5">Chave PIX</th>
              <th className="px-5 py-3.5">Valor</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5">Ação</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((w) => (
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
                <td className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-[#8A827A]">
                  {w.status}
                </td>
                <td className="px-5 py-4">
                  {w.status === "PENDING" ? (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        className="bg-forest hover:bg-forest/90"
                        onClick={async () => {
                          try {
                            await adminPatchWithdrawal(w.id, "PAID")
                            toast.success("Saque aprovado")
                            await load()
                          } catch (e) {
                            toast.error("Erro", {
                              description: e instanceof Error ? e.message : "Falha",
                            })
                          }
                        }}
                      >
                        Aprovar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-[#D4CDC2] bg-white"
                        onClick={async () => {
                          try {
                            await adminPatchWithdrawal(w.id, "REJECTED")
                            toast.success("Saque recusado")
                            await load()
                          } catch (e) {
                            toast.error("Erro", {
                              description: e instanceof Error ? e.message : "Falha",
                            })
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
        {rows.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-[#8A827A]">
            Nenhuma solicitação de saque.
          </p>
        )}
      </PanelSurface>
    </>
  )
}
