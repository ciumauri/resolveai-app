"use client"

import { useEffect, useState } from "react"
import { PanelTopBar } from "@/components/panel-shell"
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

  return (
    <>
      <PanelTopBar title="Saques" subtitle="Aprovar ou rejeitar PIX" />

      <section className="resolve-card !rounded-[14px] overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[#F7F3EC] text-left text-[11px] font-bold uppercase tracking-wider text-[#8A827A]">
            <tr>
              <th className="px-5 py-3">Usuário</th>
              <th className="px-5 py-3">Valor</th>
              <th className="px-5 py-3">PIX</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody>
            {items.map((w) => (
              <tr key={w.id} className="border-t border-[#E0D9CD]">
                <td className="px-5 py-3.5">
                  <p className="font-medium">{w.user_email}</p>
                  <p className="text-xs text-[#8A827A]">{w.user_role}</p>
                </td>
                <td className="px-5 py-3.5 font-semibold">
                  R$ {Number(w.amount_brl).toFixed(2)}
                </td>
                <td className="px-5 py-3.5 text-[#8A827A]">{w.pix_key_snapshot}</td>
                <td className="px-5 py-3.5">{w.status}</td>
                <td className="px-5 py-3.5">
                  {w.status === "PENDING" && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        className="bg-forest"
                        onClick={async () => {
                          try {
                            await adminPatchWithdrawal(w.id, "PAID")
                            toast.success("Marcado como pago")
                            await load()
                          } catch (e) {
                            toast.error("Erro", {
                              description: e instanceof Error ? e.message : "Falha",
                            })
                          }
                        }}
                      >
                        Pagar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-ink"
                        onClick={async () => {
                          try {
                            await adminPatchWithdrawal(w.id, "REJECTED")
                            toast.success("Rejeitado")
                            await load()
                          } catch (e) {
                            toast.error("Erro", {
                              description: e instanceof Error ? e.message : "Falha",
                            })
                          }
                        }}
                      >
                        Rejeitar
                      </Button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length === 0 && (
          <p className="px-5 py-8 text-sm text-[#8A827A]">Nenhum saque.</p>
        )}
      </section>
    </>
  )
}
