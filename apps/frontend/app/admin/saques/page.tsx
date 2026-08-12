"use client"

import { useCallback, useEffect, useState } from "react"
import {
  PanelSurface,
  PanelTopBar,
  PanelCompactList,
  PanelCompactRow,
  PanelDetailSheet,
  RoleBadge,
  brl,
  initialsFromEmail,
} from "@/components/panel-shell"
import { adminListWithdrawals, adminPatchWithdrawal } from "@/lib/api/services"
import { withdrawalStatusLabel } from "@/lib/admin-labels"
import { downloadCsv } from "@/lib/csv"
import { toast } from "@/lib/utils/toast"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

type Filter = "" | "PENDING" | "APPROVED" | "PAID" | "REJECTED"
type WithdrawalItem = Awaited<ReturnType<typeof adminListWithdrawals>>["items"][number]

export default function AdminSaquesPage() {
  const [items, setItems] = useState<WithdrawalItem[]>([])
  const [total, setTotal] = useState(0)
  const [filter, setFilter] = useState<Filter>("PENDING")
  const [busyId, setBusyId] = useState<string | null>(null)
  const [rejectTarget, setRejectTarget] = useState<WithdrawalItem | null>(null)
  const [rejectNotes, setRejectNotes] = useState("")
  const [detail, setDetail] = useState<WithdrawalItem | null>(null)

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

  const patchStatus = async (
    id: string,
    status: "APPROVED" | "PAID" | "REJECTED",
    notes?: string
  ) => {
    setBusyId(id)
    try {
      await adminPatchWithdrawal(id, status, notes)
      const ok =
        status === "APPROVED"
          ? "Saque aprovado — aguardando pagamento PIX"
          : status === "PAID"
            ? "Saque marcado como pago"
            : "Saque recusado"
      toast.success(ok)
      await load()
    } catch (e) {
      toast.error("Erro", {
        description: e instanceof Error ? e.message : "Falha",
      })
    } finally {
      setBusyId(null)
    }
  }

  const confirmReject = async () => {
    if (!rejectTarget) return
    await patchStatus(rejectTarget.id, "REJECTED", rejectNotes.trim() || undefined)
    setRejectTarget(null)
    setRejectNotes("")
  }

  return (
    <>
      <PanelTopBar
        title="Solicitações de saque"
        subtitle="Aprovar autoriza o PIX · marcar como pago confirma a transferência"
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ["PENDING", "Pendentes"],
                ["APPROVED", "Aprovados"],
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
                    : "border border-[#C5D4BE] bg-white text-[#7A8C7C] hover:text-ink"
                )}
              >
                {label}
                {value === "PENDING" && total > 0 && filter === "PENDING" ? ` · ${total}` : ""}
              </button>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="ml-1 border-[#C5D4BE] bg-white"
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
                    withdrawalStatusLabel(w.status),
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
        <table className="hidden w-full text-sm lg:table">
          <thead className="bg-[#EFF4EA]/80 text-left text-[10px] font-bold uppercase tracking-[0.12em] text-[#7A8C7C]">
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
              <tr key={w.id} className="border-t border-[#D0DCC8]">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#DBE6D2] text-xs font-bold text-ink">
                      {initialsFromEmail(w.user_email)}
                    </span>
                    <span className="font-medium">{w.user_email}</span>
                  </div>
                </td>
                <td className="px-5 py-4">
                  <RoleBadge role={w.user_role} />
                </td>
                <td className="px-5 py-4 text-[#7A8C7C]">{w.pix_key_snapshot || "—"}</td>
                <td className="px-5 py-4 font-semibold tabular-nums">{brl(w.amount_brl)}</td>
                <td className="px-5 py-4 text-xs text-[#7A8C7C]">{w.ref || "—"}</td>
                <td className="px-5 py-4">
                  <span
                    className={cn(
                      "rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                      w.status === "PENDING" && "bg-[#FFF4E5] text-[#B45309]",
                      w.status === "APPROVED" && "bg-[#E8EEF8] text-[#1D4ED8]",
                      w.status === "PAID" && "bg-[#E8F5EF] text-forest",
                      w.status === "REJECTED" && "bg-[#FFEDE4] text-[#C2400F]",
                      !["PENDING", "APPROVED", "PAID", "REJECTED"].includes(w.status) &&
                        "bg-[#F5F8F1] text-[#7A8C7C]"
                    )}
                  >
                    {withdrawalStatusLabel(w.status)}
                  </span>
                  {w.admin_notes ? (
                    <span className="mt-0.5 block text-[11px] text-[#7A8C7C]">{w.admin_notes}</span>
                  ) : null}
                </td>
                <td className="px-5 py-4">
                  {w.status === "PENDING" ? (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        className="bg-forest hover:bg-forest/90"
                        disabled={busyId === w.id}
                        onClick={() => patchStatus(w.id, "APPROVED")}
                      >
                        Aprovar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-[#C5D4BE] bg-white"
                        disabled={busyId === w.id}
                        onClick={() => {
                          setRejectNotes("")
                          setRejectTarget(w)
                        }}
                      >
                        Recusar
                      </Button>
                    </div>
                  ) : w.status === "APPROVED" ? (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        className="bg-ink text-cream hover:bg-ink/90"
                        disabled={busyId === w.id}
                        onClick={() => patchStatus(w.id, "PAID")}
                      >
                        Marcar pago
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-[#C5D4BE] bg-white"
                        disabled={busyId === w.id}
                        onClick={() => {
                          setRejectNotes("")
                          setRejectTarget(w)
                        }}
                      >
                        Recusar
                      </Button>
                    </div>
                  ) : (
                    <span className="text-xs text-[#7A8C7C]">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <PanelCompactList>
          {items.map((w) => (
            <PanelCompactRow
              key={w.id}
              onClick={() => setDetail(w)}
              avatar={initialsFromEmail(w.user_email)}
              title={w.user_email}
              meta={`${withdrawalStatusLabel(w.status)} · ${w.pix_key_snapshot || "sem PIX"}`}
              right={brl(w.amount_brl)}
              subRight={w.ref || undefined}
            />
          ))}
        </PanelCompactList>

        {items.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-[#7A8C7C]">
            Nenhuma solicitação neste filtro.
          </p>
        )}
      </PanelSurface>

      <PanelDetailSheet
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail?.user_email || "Saque"}
        meta={detail ? `${detail.user_role || "—"} · ${withdrawalStatusLabel(detail.status)}` : undefined}
        actions={
          detail && (detail.status === "PENDING" || detail.status === "APPROVED") ? (
            <>
              {detail.status === "PENDING" ? (
                <Button
                  className="min-h-11 w-full bg-forest hover:bg-forest/90"
                  disabled={busyId === detail.id}
                  onClick={async () => {
                    await patchStatus(detail.id, "APPROVED")
                    setDetail(null)
                  }}
                >
                  Aprovar
                </Button>
              ) : (
                <Button
                  className="min-h-11 w-full bg-ink text-cream hover:bg-ink/90"
                  disabled={busyId === detail.id}
                  onClick={async () => {
                    await patchStatus(detail.id, "PAID")
                    setDetail(null)
                  }}
                >
                  Marcar pago
                </Button>
              )}
              <Button
                variant="outline"
                className="min-h-11 w-full border-[#C5D4BE] bg-white"
                disabled={busyId === detail.id}
                onClick={() => {
                  setRejectNotes("")
                  setRejectTarget(detail)
                  setDetail(null)
                }}
              >
                Recusar
              </Button>
            </>
          ) : null
        }
      >
        {detail ? (
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-3 border-b border-[#EAF1E4] pb-2">
              <dt className="text-[#7A8C7C]">Valor</dt>
              <dd className="font-display font-extrabold">{brl(detail.amount_brl)}</dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-[#EAF1E4] pb-2">
              <dt className="text-[#7A8C7C]">Chave PIX</dt>
              <dd className="max-w-[60%] truncate text-right font-medium">
                {detail.pix_key_snapshot || "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-[#EAF1E4] pb-2">
              <dt className="text-[#7A8C7C]">Ref</dt>
              <dd className="text-right">{detail.ref || "—"}</dd>
            </div>
            {detail.admin_notes ? (
              <div className="flex justify-between gap-3">
                <dt className="text-[#7A8C7C]">Notas</dt>
                <dd className="max-w-[60%] text-right">{detail.admin_notes}</dd>
              </div>
            ) : null}
          </dl>
        ) : null}
      </PanelDetailSheet>

      <Dialog
        open={!!rejectTarget}
        onOpenChange={(open) => {
          if (!open) {
            setRejectTarget(null)
            setRejectNotes("")
          }
        }}
      >
        <DialogContent className="border-[#D0DCC8] bg-[#EFF4EA] sm:max-w-md" showClose>
          <DialogHeader>
            <DialogTitle className="font-display text-xl text-ink">Recusar saque</DialogTitle>
            <DialogDescription className="text-[#57504A]">
              {rejectTarget
                ? `${rejectTarget.user_email || "Solicitante"} · ${brl(rejectTarget.amount_brl)}`
                : "Informe o motivo, se quiser."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="reject-notes">Motivo da recusa (opcional)</Label>
            <Input
              id="reject-notes"
              value={rejectNotes}
              onChange={(e) => setRejectNotes(e.target.value)}
              placeholder="Ex.: chave PIX inválida"
              className="border-[#C5D4BE] bg-white"
              autoFocus
            />
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              className="border-[#C5D4BE] bg-white"
              onClick={() => {
                setRejectTarget(null)
                setRejectNotes("")
              }}
              disabled={busyId === rejectTarget?.id}
            >
              Cancelar
            </Button>
            <Button
              className="bg-ink text-cream hover:bg-ink/90"
              onClick={confirmReject}
              disabled={busyId === rejectTarget?.id}
            >
              {busyId === rejectTarget?.id ? "Recusando…" : "Confirmar recusa"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
