"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import {
  PanelSurface,
  PanelTopBar,
  PanelCompactList,
  PanelCompactRow,
  PanelDetailSheet,
  brl,
} from "@/components/panel-shell"
import {
  adminListDisputes,
  adminResolveDispute,
  type AdminDispute,
} from "@/lib/api/services"
import { toast } from "@/lib/utils/toast"
import { cn } from "@/lib/utils"

type Tab = "OPEN" | "RESOLVED"

function shortEmail(email?: string | null) {
  if (!email) return "—"
  const [name, domain] = email.split("@")
  if (!domain) return email
  const short = name.length <= 8 ? name : `${name.slice(0, 1)}. ${name.slice(-4)}`
  return `${short}@${domain.split(".")[0]}`
}

function partyLabel(d: AdminDispute) {
  const a = d.contratante_email?.split("@")[0] || "?"
  const b = d.prestador_email?.split("@")[0] || "?"
  const short = (s: string) => (s.length <= 10 ? s : `${s[0]}. ${s.slice(-5)}`)
  return `${short(a)} × ${short(b)}`
}

function deadlineLabel(iso?: string | null) {
  if (!iso) return "—"
  const ms = new Date(iso).getTime() - Date.now()
  if (ms <= 0) return "vencido"
  const h = Math.floor(ms / 3_600_000)
  if (h < 24) return `${Math.max(1, h)} H`
  return `${Math.ceil(h / 24)} D`
}

export default function AdminChamadosPage() {
  const [items, setItems] = useState<AdminDispute[]>([])
  const [heldOpen, setHeldOpen] = useState("0")
  const [tab, setTab] = useState<Tab>("OPEN")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [mobileSheet, setMobileSheet] = useState(false)
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    const fromUrl =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("dispute")
        : null
    adminListDisputes({ limit: 100 })
      .then((r) => {
        setItems(r.items)
        setHeldOpen(r.held_open)
        setSelectedId((prev) => {
          const preferred = fromUrl || prev
          if (preferred && r.items.some((d) => d.id === preferred)) return preferred
          const open = r.items.find((d) => d.status === "OPEN")
          return open?.id || r.items[0]?.id || null
        })
      })
      .catch((e) => toast.error("Erro", { description: e.message }))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    const sel = items.find((d) => d.id === selectedId)
    if (sel?.status === "RESOLVED") setTab("RESOLVED")
    if (sel?.status === "OPEN") setTab("OPEN")
  }, [items, selectedId])

  const filtered = useMemo(
    () => items.filter((d) => d.status === tab),
    [items, tab]
  )

  const openCount = useMemo(() => items.filter((d) => d.status === "OPEN").length, [items])
  const selected = items.find((d) => d.id === selectedId) || null

  async function decide(resolution: "RELEASE_FULL" | "SPLIT" | "REFUND") {
    if (!selected || selected.status !== "OPEN") return
    setBusy(true)
    try {
      await adminResolveDispute(selected.id, { resolution })
      toast.success("Chamado resolvido")
      load()
    } catch (e) {
      toast.error("Erro", { description: e instanceof Error ? e.message : "Falha" })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PanelTopBar
        title="Chamados abertos"
        subtitle={`${brl(heldOpen)} retidos até a decisão`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTab("OPEN")}
              className={cn(
                "rounded-[10px] px-4 py-2.5 text-sm font-bold transition",
                tab === "OPEN"
                  ? "bg-ink text-cream"
                  : "border border-[#C5D4BE] bg-white text-[#7A8C7C]"
              )}
            >
              Abertos {openCount}
            </button>
            <button
              type="button"
              onClick={() => setTab("RESOLVED")}
              className={cn(
                "rounded-[10px] px-4 py-2.5 text-sm font-bold transition",
                tab === "RESOLVED"
                  ? "bg-ink text-cream"
                  : "border border-[#C5D4BE] bg-white text-[#7A8C7C]"
              )}
            >
              Resolvidos
            </button>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <PanelSurface className="min-w-0 overflow-hidden">
          <table className="hidden w-full text-sm lg:table">
            <thead className="bg-[#EFF4EA]/80 text-left text-[10px] font-bold uppercase tracking-[0.12em] text-[#7A8C7C]">
              <tr>
                <th className="px-5 py-3.5">Pedido</th>
                <th className="px-5 py-3.5">Motivo</th>
                <th className="px-5 py-3.5">Partes</th>
                <th className="px-5 py-3.5">Retido</th>
                <th className="px-5 py-3.5">Prazo</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((d) => {
                const active = d.id === selectedId
                return (
                  <tr
                    key={d.id}
                    onClick={() => setSelectedId(d.id)}
                    className={cn(
                      "cursor-pointer border-t border-[#D0DCC8] align-top transition",
                      active ? "bg-[#F5F8F1]" : "hover:bg-[#EFF4EA]/60"
                    )}
                  >
                    <td className="px-5 py-4 font-semibold tabular-nums">
                      #{d.order_ref || d.service_order_id.slice(0, 4)}
                    </td>
                    <td className="max-w-[220px] px-5 py-4 font-medium text-ink">
                      <span className="line-clamp-2">{d.reason}</span>
                    </td>
                    <td className="px-5 py-4 text-[#57504A]">{partyLabel(d)}</td>
                    <td className="whitespace-nowrap px-5 py-4 font-semibold tabular-nums">
                      {brl(d.held_amount)}
                    </td>
                    <td className="px-5 py-4">
                      {d.status === "OPEN" ? (
                        <span className="inline-flex rounded-md border border-red-300 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-red-700">
                          {deadlineLabel(d.deadline_at)}
                        </span>
                      ) : (
                        <span className="text-xs text-[#7A8C7C]">
                          {d.resolution || "resolvido"}
                        </span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          <PanelCompactList>
            {filtered.map((d) => (
              <PanelCompactRow
                key={d.id}
                onClick={() => {
                  setSelectedId(d.id)
                  setMobileSheet(true)
                }}
                avatar={(d.order_ref || d.service_order_id).slice(0, 2).toUpperCase()}
                title={`#${d.order_ref || d.service_order_id.slice(0, 4)}`}
                meta={`${d.reason} · ${partyLabel(d)}`}
                right={brl(d.held_amount)}
                subRight={
                  d.status === "OPEN"
                    ? deadlineLabel(d.deadline_at)
                    : d.resolution || "resolvido"
                }
              />
            ))}
          </PanelCompactList>

          {filtered.length === 0 && (
            <p className="px-5 py-10 text-center text-sm text-[#7A8C7C]">
              Nenhum chamado nesta aba.
            </p>
          )}
        </PanelSurface>

        <PanelSurface className="hidden min-w-0 p-4 md:p-5 lg:block">
          <DisputeDetail selected={selected} busy={busy} onDecide={decide} />
        </PanelSurface>
      </div>

      <PanelDetailSheet
        open={mobileSheet && !!selected}
        onClose={() => setMobileSheet(false)}
        title={
          selected
            ? `Pedido #${selected.order_ref || selected.service_order_id.slice(0, 4)}`
            : "Chamado"
        }
        meta={
          selected
            ? `${shortEmail(selected.contratante_email)} × ${shortEmail(selected.prestador_email)} · ${brl(selected.gross_amount || "0")}`
            : undefined
        }
        actions={
          selected?.status === "OPEN" ? (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  await decide("RELEASE_FULL")
                  setMobileSheet(false)
                }}
                className="min-h-11 w-full rounded-[12px] bg-[#1F6B4A] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#18553a] disabled:opacity-60"
              >
                Liberar 100% ao prestador
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  await decide("SPLIT")
                  setMobileSheet(false)
                }}
                className="min-h-11 w-full rounded-[12px] border border-ink bg-white px-4 py-3 text-sm font-bold text-ink transition hover:bg-[#EFF4EA] disabled:opacity-60"
              >
                Dividir – reembolsar parte
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  await decide("REFUND")
                  setMobileSheet(false)
                }}
                className="min-h-11 w-full rounded-[12px] border border-red-500 bg-white px-4 py-3 text-sm font-bold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
              >
                Reembolsar o cliente
              </button>
            </>
          ) : null
        }
      >
        {selected ? (
          <DisputeDetailBody selected={selected} showActions={false} busy={busy} onDecide={decide} />
        ) : null}
      </PanelDetailSheet>
    </>
  )
}

function DisputeDetail({
  selected,
  busy,
  onDecide,
}: {
  selected: AdminDispute | null
  busy: boolean
  onDecide: (r: "RELEASE_FULL" | "SPLIT" | "REFUND") => void
}) {
  if (!selected) {
    return <p className="text-sm text-[#7A8C7C]">Selecione um chamado.</p>
  }
  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-lg font-extrabold">
            Pedido #{selected.order_ref || selected.service_order_id.slice(0, 4)}
          </p>
          <p className="mt-1 break-words text-sm text-[#57504A]">
            {shortEmail(selected.contratante_email)} × {shortEmail(selected.prestador_email)} ·{" "}
            {brl(selected.gross_amount || "0")}
          </p>
        </div>
        {selected.status === "OPEN" ? (
          <span className="shrink-0 rounded-md border border-red-400 bg-red-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-red-700">
            Retido
          </span>
        ) : (
          <span className="shrink-0 rounded-md bg-[#F5F8F1] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink">
            {selected.resolution || "Resolvido"}
          </span>
        )}
      </div>
      <DisputeDetailBody selected={selected} showActions busy={busy} onDecide={onDecide} />
    </>
  )
}

function DisputeDetailBody({
  selected,
  showActions,
  busy,
  onDecide,
}: {
  selected: AdminDispute
  showActions: boolean
  busy: boolean
  onDecide: (r: "RELEASE_FULL" | "SPLIT" | "REFUND") => void
}) {
  return (
    <>
      <div className={cn("space-y-3", showActions ? "mt-4" : "")}>
        <div className="rounded-[12px] bg-[#EFF4EA] px-3.5 py-3 text-sm text-ink">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#7A8C7C]">
            Cliente
          </p>
          <p className="mt-1 break-words">{selected.client_message || selected.reason}</p>
        </div>
        {selected.provider_message ? (
          <div className="rounded-[12px] border border-[#D0DCC8] bg-white px-3.5 py-3 text-sm text-ink">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#7A8C7C]">
              Prestador
            </p>
            <p className="mt-1 break-words">{selected.provider_message}</p>
          </div>
        ) : null}
      </div>

      {showActions ? (
        <>
          <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#7A8C7C]">
            Decisão
          </p>
          {selected.status === "OPEN" ? (
            <div className="mt-2 space-y-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => onDecide("RELEASE_FULL")}
                className="w-full rounded-[12px] bg-[#1F6B4A] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#18553a] disabled:opacity-60"
              >
                Liberar 100% ao prestador
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onDecide("SPLIT")}
                className="w-full rounded-[12px] border border-ink bg-white px-4 py-3 text-sm font-bold text-ink transition hover:bg-[#EFF4EA] disabled:opacity-60"
              >
                Dividir – reembolsar parte
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onDecide("REFUND")}
                className="w-full rounded-[12px] border border-red-500 bg-white px-4 py-3 text-sm font-bold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
              >
                Reembolsar o cliente
              </button>
            </div>
          ) : (
            <p className="mt-2 text-sm text-[#57504A]">
              Resolvido em{" "}
              {selected.resolved_at
                ? new Date(selected.resolved_at).toLocaleString("pt-BR")
                : "—"}
            </p>
          )}
        </>
      ) : selected.status === "RESOLVED" ? (
        <p className="mt-4 text-sm text-[#57504A]">
          Resolvido em{" "}
          {selected.resolved_at ? new Date(selected.resolved_at).toLocaleString("pt-BR") : "—"}
        </p>
      ) : null}

      <p className="mt-4 text-xs leading-relaxed text-[#7A8C7C]">
        A comissão do gerente segue o mesmo destino do repasse do prestador.
      </p>

      <Link
        href={`/admin/pedidos/${selected.service_order_id}`}
        className="mt-4 inline-flex text-sm font-semibold text-ink underline-offset-2 hover:underline"
      >
        Ver pedido · ledger →
      </Link>
    </>
  )
}
