"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { PanelSurface, PanelTopBar } from "@/components/panel-shell"
import {
  adminApproveVerification,
  adminListVerifications,
  adminRejectVerification,
  type AdminVerification,
} from "@/lib/api/services"
import { toast } from "@/lib/utils/toast"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

type Tab = "PENDING" | "REJECTED" | "APPROVED" | "UNVERIFIED"

function maskCpf(cpf?: string | null) {
  if (!cpf || cpf.length !== 11) return cpf || "—"
  return `${cpf.slice(0, 3)}.***.***-${cpf.slice(9)}`
}

function statusLabel(s: string) {
  const map: Record<string, string> = {
    PENDING: "Em análise",
    REJECTED: "Rejeitado",
    APPROVED: "Aprovado",
    UNVERIFIED: "Não enviado",
  }
  return map[s] || s
}

/** D6 — fila de verificação KYC */
export default function AdminVerificacaoPage() {
  const [items, setItems] = useState<AdminVerification[]>([])
  const [pendingCount, setPendingCount] = useState(0)
  const [tab, setTab] = useState<Tab>("PENDING")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [rejectReason, setRejectReason] = useState("")

  const load = useCallback(() => {
    adminListVerifications({ status: tab, limit: 100 })
      .then((r) => {
        setItems(r.items)
        setPendingCount(r.pending_count)
        setSelectedId((prev) => {
          if (prev && r.items.some((d) => d.id === prev)) return prev
          return r.items[0]?.id || null
        })
      })
      .catch((e) => toast.error("Erro", { description: e.message }))
  }, [tab])

  useEffect(() => {
    load()
  }, [load])

  const selected = useMemo(
    () => items.find((d) => d.id === selectedId) || null,
    [items, selectedId]
  )

  async function approve() {
    if (!selected) return
    setBusy(true)
    try {
      await adminApproveVerification(selected.id)
      toast.success("Prestador aprovado — já pode orçar")
      setRejectReason("")
      load()
    } catch (e) {
      toast.error("Erro", { description: e instanceof Error ? e.message : "Falha" })
    } finally {
      setBusy(false)
    }
  }

  async function reject() {
    if (!selected) return
    const reason = rejectReason.trim()
    if (reason.length < 3) {
      toast.error("Informe o motivo", { description: "Mínimo 3 caracteres para pedir novo doc." })
      return
    }
    setBusy(true)
    try {
      await adminRejectVerification(selected.id, { reason })
      toast.success("Verificação rejeitada — prestador precisa reenviar")
      setRejectReason("")
      load()
    } catch (e) {
      toast.error("Erro", { description: e instanceof Error ? e.message : "Falha" })
    } finally {
      setBusy(false)
    }
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: "PENDING", label: `Pendentes${pendingCount ? ` (${pendingCount})` : ""}` },
    { id: "REJECTED", label: "Rejeitados" },
    { id: "UNVERIFIED", label: "Não enviados" },
    { id: "APPROVED", label: "Aprovados" },
  ]

  return (
    <>
      <PanelTopBar
        title="Verificação"
        subtitle="Fila KYC · aprovar ou pedir novo documento"
      />
      <div className="flex flex-wrap gap-2 px-1 pb-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-medium transition",
              tab === t.id
                ? "bg-[#1C1917] text-white"
                : "bg-white text-[#5C534A] ring-1 ring-[#E8E2D9]"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <PanelSurface className="overflow-hidden p-0">
          {items.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#8A827A]">Nenhum item nesta aba.</p>
          ) : (
            <ul className="divide-y divide-[#EFEAE3]">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={cn(
                      "flex w-full flex-col gap-0.5 px-4 py-3 text-left transition",
                      selectedId === item.id ? "bg-[#FFF8F0]" : "hover:bg-[#FAF7F2]"
                    )}
                  >
                    <span className="text-sm font-medium text-[#1C1917]">
                      {item.full_name || item.email}
                    </span>
                    <span className="text-xs text-[#8A827A]">
                      {item.email} · {maskCpf(item.cpf)} · {statusLabel(item.verification_status)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </PanelSurface>

        <PanelSurface className="space-y-4 p-6">
          {!selected ? (
            <p className="text-sm text-[#8A827A]">Selecione um prestador na lista.</p>
          ) : (
            <>
              <div>
                <h2 className="text-lg font-semibold text-[#1C1917]">
                  {selected.full_name || "Sem nome"}
                </h2>
                <p className="text-sm text-[#8A827A]">{selected.email}</p>
                <p className="mt-1 text-xs uppercase tracking-wide text-[#A89F93]">
                  {statusLabel(selected.verification_status)}
                </p>
              </div>

              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-xs text-[#8A827A]">CPF</dt>
                  <dd className="font-medium">{maskCpf(selected.cpf)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#8A827A]">Nascimento</dt>
                  <dd className="font-medium">{selected.birth_date || "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#8A827A]">Doc frente</dt>
                  <dd>{selected.verification_doc_front ? "✓" : "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#8A827A]">Doc verso</dt>
                  <dd>{selected.verification_doc_back ? "✓" : "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#8A827A]">Selfie</dt>
                  <dd>{selected.verification_selfie ? "✓" : "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#8A827A]">Enviado em</dt>
                  <dd className="text-xs">
                    {selected.verification_submitted_at
                      ? new Date(selected.verification_submitted_at).toLocaleString("pt-BR")
                      : "—"}
                  </dd>
                </div>
              </dl>

              {selected.verification_reject_reason ? (
                <p className="rounded-lg bg-[#FFF1F0] px-3 py-2 text-sm text-[#9B2C2C]">
                  Última rejeição: {selected.verification_reject_reason}
                </p>
              ) : null}

              {selected.verification_status === "PENDING" ||
              selected.verification_status === "UNVERIFIED" ? (
                <div className="space-y-3 border-t border-[#EFEAE3] pt-4">
                  <Button
                    disabled={busy}
                    onClick={approve}
                    className="w-full bg-[#2F5D50] hover:bg-[#264A41]"
                  >
                    Aprovar — liberar orçamentos
                  </Button>
                  <div className="space-y-2">
                    <label className="text-xs text-[#8A827A]">Motivo para pedir novo doc</label>
                    <textarea
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      rows={2}
                      className="w-full rounded-lg border border-[#D4CDC2] bg-white px-3 py-2 text-sm"
                      placeholder="Ex.: selfie ilegível, CPF não confere…"
                    />
                    <Button
                      disabled={busy}
                      variant="outline"
                      onClick={reject}
                      className="w-full border-[#D4CDC2]"
                    >
                      Pedir novo documento
                    </Button>
                  </div>
                </div>
              ) : selected.verification_status === "REJECTED" ? (
                <Button
                  disabled={busy}
                  onClick={approve}
                  className="w-full bg-[#2F5D50] hover:bg-[#264A41]"
                >
                  Aprovar mesmo assim
                </Button>
              ) : (
                <p className="text-sm text-[#8A827A]">Este prestador já está aprovado.</p>
              )}
            </>
          )}
        </PanelSurface>
      </div>
    </>
  )
}
