"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { PanelTopBar } from "@/components/panel-shell"
import {
  adminApproveVerification,
  adminListVerifications,
  adminRejectVerification,
  type AdminVerification,
} from "@/lib/api/services"
import { isValidCpf } from "@/lib/br-documents"
import { toast } from "@/lib/utils/toast"
import { cn } from "@/lib/utils"

type QueueFilter = "PENDING" | "REJECTED" | "APPROVED"

function initials(name?: string | null, email?: string | null) {
  const src = (name || email || "?").trim()
  const parts = src.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return src.slice(0, 2).toUpperCase()
}

function formatCpf(cpf?: string | null) {
  if (!cpf || cpf.length !== 11) return cpf || "—"
  return `${cpf.slice(0, 3)}.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-${cpf.slice(9)}`
}

function formatBirth(raw?: string | null) {
  if (!raw) return null
  const d = raw.replace(/\D/g, "")
  if (d.length === 8) return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`
  return raw
}

function agoLabel(iso?: string | null) {
  if (!iso) return "—"
  const ms = Date.now() - new Date(iso).getTime()
  if (ms < 0) return "agora"
  const m = Math.floor(ms / 60_000)
  if (m < 60) return `há ${Math.max(1, m)} min`
  const h = Math.floor(m / 60)
  if (h < 48) return `há ${h} h`
  return `há ${Math.floor(h / 24)} d`
}

function queueFlag(item: AdminVerification): { label: string; tone: "new" | "review" | "bad" | "ok" } {
  if (item.verification_status === "APPROVED") return { label: "Aprovado", tone: "ok" }
  if (item.verification_status === "REJECTED") return { label: "Reenvio", tone: "review" }
  if (item.cpf && !isValidCpf(item.cpf)) return { label: "CPF irregular", tone: "bad" }
  if (item.verification_admin_notes) return { label: "Revisar", tone: "review" }
  const submitted = item.verification_submitted_at
    ? Date.now() - new Date(item.verification_submitted_at).getTime()
    : 0
  if (submitted > 12 * 3_600_000) return { label: "Revisar", tone: "review" }
  return { label: "Novo", tone: "new" }
}

export function notifyKycPendingCount(count: number) {
  if (typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent("resolveai:kyc-pending", { detail: { count } }))
}

function pixMatchesCpf(item: AdminVerification): boolean | null {
  if (!item.cpf || !item.payout_pix_key) return null
  if ((item.payout_pix_key_type || "").toUpperCase() !== "CPF") return null
  const digits = item.payout_pix_key.replace(/\D/g, "")
  return digits === item.cpf
}

/** D6 — Fila de verificação (hi-fi) */
export default function AdminVerificacaoPage() {
  const [items, setItems] = useState<AdminVerification[]>([])
  const [pendingCount, setPendingCount] = useState(0)
  const [oldestAt, setOldestAt] = useState<string | null>(null)
  const [filter, setFilter] = useState<QueueFilter>("PENDING")
  const [oldestFirst, setOldestFirst] = useState(true)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [notes, setNotes] = useState("")
  const [rejectReason, setRejectReason] = useState("")

  const load = useCallback((opts?: { keepId?: string | null; switchTo?: QueueFilter }) => {
    const nextFilter = opts?.switchTo ?? filter
    adminListVerifications({ status: nextFilter, limit: 100, oldest_first: oldestFirst })
      .then((r) => {
        if (opts?.switchTo) setFilter(opts.switchTo)
        setItems(r.items)
        setPendingCount(r.pending_count)
        setOldestAt(r.oldest_pending_at || null)
        notifyKycPendingCount(r.pending_count)
        setSelectedId((prev) => {
          const prefer = opts?.keepId ?? prev
          if (prefer && r.items.some((d) => d.id === prefer)) return prefer
          return r.items[0]?.id || null
        })
      })
      .catch((e) => toast.error("Erro", { description: e.message }))
  }, [filter, oldestFirst])

  useEffect(() => {
    load()
  }, [load])

  const selected = useMemo(
    () => items.find((d) => d.id === selectedId) || null,
    [items, selectedId]
  )

  useEffect(() => {
    setNotes(selected?.verification_admin_notes || "")
    setRejectReason(selected?.verification_reject_reason || "")
  }, [selected?.id])

  async function approve() {
    if (!selected) return
    const id = selected.id
    setBusy(true)
    try {
      await adminApproveVerification(id, { admin_notes: notes.trim() || undefined })
      toast.success("Prestador aprovado — já pode orçar")
      // Sai da fila pendente, mas permanece visível em Aprovados
      load({ keepId: id, switchTo: "APPROVED" })
    } catch (e) {
      toast.error("Erro", { description: e instanceof Error ? e.message : "Falha" })
    } finally {
      setBusy(false)
    }
  }

  async function requestNewDoc() {
    if (!selected) return
    const reason = rejectReason.trim() || "Documento ilegível — enviar novamente"
    setBusy(true)
    try {
      await adminRejectVerification(selected.id, {
        reason,
        admin_notes: notes.trim() || undefined,
      })
      toast.success("Pedido de novo documento enviado")
      load({ keepId: selected.id, switchTo: "REJECTED" })
    } catch (e) {
      toast.error("Erro", { description: e instanceof Error ? e.message : "Falha" })
    } finally {
      setBusy(false)
    }
  }

  async function refuse() {
    if (!selected) return
    const reason = rejectReason.trim()
    if (reason.length < 3) {
      toast.error("Informe o motivo", { description: "Obrigatório para recusar o cadastro." })
      return
    }
    setBusy(true)
    try {
      await adminRejectVerification(selected.id, {
        reason: `Recusado: ${reason}`,
        admin_notes: notes.trim() || undefined,
      })
      toast.success("Cadastro recusado")
      load({ keepId: selected.id, switchTo: "REJECTED" })
    } catch (e) {
      toast.error("Erro", { description: e instanceof Error ? e.message : "Falha" })
    } finally {
      setBusy(false)
    }
  }

  const subtitle =
    filter === "PENDING"
      ? `${pendingCount} na fila${oldestAt ? ` · mais antigo ${agoLabel(oldestAt)}` : ""}`
      : filter === "REJECTED"
        ? "Aguardando reenvio de documentos"
        : "Aprovados — liberados para orçar"

  const canAct =
    selected &&
    (selected.verification_status === "PENDING" || selected.verification_status === "UNVERIFIED")

  const pixOk = selected ? pixMatchesCpf(selected) : null
  const cpfOk = selected?.cpf ? isValidCpf(selected.cpf) : null

  return (
    <>
      <PanelTopBar
        title="Verificação de prestadores"
        subtitle={subtitle}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFilter("PENDING")}
              className={cn(
                "rounded-[9px] border px-3.5 py-2 text-[13px] font-semibold transition",
                filter === "PENDING"
                  ? "border-ink bg-ink text-cream"
                  : "border-[#E0D9CD] bg-[#F2EEE7] text-ink"
              )}
            >
              Na fila {pendingCount ? `(${pendingCount})` : ""}
            </button>
            <button
              type="button"
              onClick={() => setFilter("REJECTED")}
              className={cn(
                "rounded-[9px] border px-3.5 py-2 text-[13px] font-semibold transition",
                filter === "REJECTED"
                  ? "border-ink bg-ink text-cream"
                  : "border-[#E0D9CD] bg-[#F2EEE7] text-ink"
              )}
            >
              Reenvio
            </button>
            <button
              type="button"
              onClick={() => setFilter("APPROVED")}
              className={cn(
                "rounded-[9px] border px-3.5 py-2 text-[13px] font-semibold transition",
                filter === "APPROVED"
                  ? "border-ink bg-ink text-cream"
                  : "border-[#E0D9CD] bg-[#F2EEE7] text-ink"
              )}
            >
              Aprovados
            </button>
            <button
              type="button"
              onClick={() => setOldestFirst((v) => !v)}
              className="rounded-[9px] border border-[#E0D9CD] bg-[#F2EEE7] px-3.5 py-2 text-[13px] font-semibold text-ink"
            >
              {oldestFirst ? "Mais antigos" : "Mais recentes"}
            </button>
          </div>
        }
      />

      <div className="flex min-h-[calc(100vh-11rem)] overflow-hidden rounded-2xl border border-[#E0D9CD] bg-white">
        {/* Lista — coluna esquerda hi-fi */}
        <div className="flex w-full max-w-[400px] flex-col border-r border-[#E0D9CD]">
          {items.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#8A827A]">
              {filter === "APPROVED"
                ? "Nenhum aprovado ainda."
                : filter === "REJECTED"
                  ? "Nenhum reenvio pendente."
                  : "Ninguém nesta fila."}
            </p>
          ) : (
            <ul className="overflow-y-auto">
              {items.map((item) => {
                const flag = queueFlag(item)
                const sel = selectedId === item.id
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className={cn(
                        "flex w-full items-center gap-3 border-b border-[#E0D9CD] px-4 py-3.5 text-left transition",
                        sel
                          ? "border-l-[3px] border-l-brand bg-[#FFF8F0]"
                          : "border-l-[3px] border-l-transparent hover:bg-[#FAF7F2]"
                      )}
                    >
                      <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border border-[#E0D9CD] bg-[#DCD5C8] font-display text-sm font-extrabold text-ink">
                        {initials(item.full_name, item.email)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[15px] font-bold text-ink">
                          {item.full_name || item.email.split("@")[0]}
                        </div>
                        <div className="truncate text-xs text-[#8A827A]">
                          {[item.city_name, item.referral_code].filter(Boolean).join(" · ") ||
                            item.email}
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="mb-1 text-xs text-[#8A827A]">
                          {agoLabel(item.verification_submitted_at)}
                        </div>
                        <span
                          className={cn(
                            "inline-block rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                            flag.tone === "bad" && "border-[#B3261E] text-[#B3261E]",
                            flag.tone === "review" && "border-brand text-brand",
                            flag.tone === "new" && "border-[#C9C1B4] text-[#8A827A]",
                            flag.tone === "ok" && "border-forest text-forest"
                          )}
                        >
                          {flag.label}
                        </span>
                      </div>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* Detalhe */}
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-6 lg:p-7">
          {!selected ? (
            <p className="text-sm text-[#8A827A]">Selecione um prestador na fila.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-ink font-display text-xl font-black text-cream">
                  {initials(selected.full_name, selected.email)}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-2xl font-black tracking-tight text-ink">
                    {selected.full_name || "Sem nome"}
                  </h2>
                  <p className="text-[13px] text-[#8A827A]">
                    CPF {formatCpf(selected.cpf)}
                    {formatBirth(selected.birth_date) ? ` · nasc. ${formatBirth(selected.birth_date)}` : ""}
                    {selected.city_name ? ` · ${selected.city_name}` : ""}
                  </p>
                  <p className="mt-0.5 text-xs text-[#A89F93]">{selected.email}</p>
                </div>
                {(selected.referred_by_name || selected.referral_code) && (
                  <div className="rounded-[11px] border border-[#E0D9CD] bg-[#F2EEE7] px-4 py-2.5 text-[13px]">
                    <div className="mb-0.5 text-[10px] font-bold uppercase tracking-wider text-[#8A827A]">
                      Indicada por
                    </div>
                    <div className="font-bold text-ink">
                      {[selected.referred_by_name, selected.referral_code].filter(Boolean).join(" · ")}
                    </div>
                  </div>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <DocCard
                  label="Documento · frente"
                  ok={selected.verification_doc_front}
                />
                <DocCard label="Documento · verso" ok={selected.verification_doc_back} />
                <DocCard label="Selfie com documento" ok={selected.verification_selfie} />
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-[13px] border border-[#E0D9CD] bg-white p-[18px]">
                  <div className="mb-3 text-[10px] font-bold uppercase tracking-wider text-[#8A827A]">
                    Checagens automáticas
                  </div>
                  <CheckRow
                    label="CPF na Receita"
                    value={
                      cpfOk === null ? "—" : cpfOk ? "regular ✓" : "irregular"
                    }
                    ok={cpfOk === true}
                    warn={cpfOk === false}
                  />
                  <CheckRow
                    label="Nome × documento"
                    value={selected.full_name ? "confere ✓" : "sem nome"}
                    ok={!!selected.full_name}
                    warn={!selected.full_name}
                  />
                  <CheckRow
                    label="Selfie × documento"
                    value={
                      selected.verification_selfie ? "enviada — revisar" : "ausente"
                    }
                    ok={false}
                    warn={selected.verification_selfie}
                  />
                  <CheckRow
                    label="Chave PIX × CPF"
                    value={
                      pixOk === null
                        ? selected.payout_pix_key
                          ? `${selected.payout_pix_key_type || "chave"} salva`
                          : "sem PIX"
                        : pixOk
                          ? "mesmo titular ✓"
                          : "não confere"
                    }
                    ok={pixOk === true}
                    warn={pixOk === false}
                  />
                </div>

                <div className="rounded-[13px] border border-[#E0D9CD] bg-white p-[18px]">
                  <div className="mb-3 text-[10px] font-bold uppercase tracking-wider text-[#8A827A]">
                    Nota interna
                  </div>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={4}
                    placeholder="Ex.: Foto da selfie está escura. Pedir nova antes de aprovar?"
                    className="w-full resize-none rounded-lg border-0 bg-transparent text-sm leading-relaxed text-[#57504A] outline-none placeholder:text-[#C9C1B4]"
                  />
                  {selected.verification_reject_reason ? (
                    <p className="mt-2 border-t border-[#EFEAE3] pt-2 text-xs text-[#B3261E]">
                      Último motivo: {selected.verification_reject_reason}
                    </p>
                  ) : null}
                </div>
              </div>

              {canAct ? (
                <div className="mt-auto space-y-3 border-t border-[#E0D9CD] pt-4">
                  <input
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Motivo (obrigatório para recusar / opcional p/ novo doc)"
                    className="w-full rounded-xl border border-[#E0D9CD] bg-[#F2EEE7] px-3 py-2.5 text-sm outline-none focus:border-ink"
                  />
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={approve}
                      className="rounded-xl bg-forest px-6 py-3.5 text-[15px] font-bold text-white transition hover:bg-[#0B5A42] disabled:opacity-60"
                    >
                      Aprovar prestador
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={requestNewDoc}
                      className="rounded-xl border border-ink bg-white px-5 py-3.5 text-[15px] font-bold text-ink transition hover:bg-[#F2EEE7] disabled:opacity-60"
                    >
                      Pedir novo documento
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={refuse}
                      className="rounded-xl border border-[#B3261E] bg-white px-5 py-3.5 text-[15px] font-bold text-[#B3261E] transition hover:bg-[#FBE8E6] disabled:opacity-60"
                    >
                      Recusar
                    </button>
                    <span className="ml-auto text-[13px] text-[#8A827A]">
                      Aprovar libera envio de orçamento na hora.
                    </span>
                  </div>
                </div>
              ) : selected.verification_status === "REJECTED" ? (
                <div className="mt-auto border-t border-[#E0D9CD] pt-4">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={approve}
                    className="rounded-xl bg-forest px-6 py-3.5 text-[15px] font-bold text-white"
                  >
                    Aprovar mesmo assim
                  </button>
                </div>
              ) : (
                <p className="mt-auto text-sm text-[#8A827A]">Este prestador já está aprovado.</p>
              )}
            </>
          )}
        </div>
      </div>
    </>
  )
}

function DocCard({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="overflow-hidden rounded-[13px] border border-[#E0D9CD] bg-white">
      <div
        className={cn(
          "flex h-[150px] items-center justify-center",
          ok ? "bg-[#E3F1EA]" : "bg-[#DCD5C8]"
        )}
      >
        <span
          className={cn(
            "text-sm font-semibold",
            ok ? "text-forest" : "text-[#8A827A]"
          )}
        >
          {ok ? "Enviado ✓" : "Aguardando"}
        </span>
      </div>
      <div className="px-3.5 py-2.5 text-[13px] font-semibold text-ink">{label}</div>
    </div>
  )
}

function CheckRow({
  label,
  value,
  ok,
  warn,
}: {
  label: string
  value: string
  ok?: boolean
  warn?: boolean
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 text-sm">
      <span className="text-ink">{label}</span>
      <span
        className={cn(
          "font-bold",
          ok && "text-forest",
          warn && !ok && "text-[#C2400F]",
          !ok && !warn && "text-[#8A827A]"
        )}
      >
        {value}
      </span>
    </div>
  )
}
