"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import {
  PanelSurface,
  PanelTopBar,
  PanelCompactList,
  PanelCompactRow,
  brl,
  initialsFromEmail,
} from "@/components/panel-shell"
import { getMyNetwork } from "@/lib/api/services"
import { toast } from "@/lib/utils/toast"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

export default function GerenteIndicadosPage() {
  const [items, setItems] = useState<
    Awaited<ReturnType<typeof getMyNetwork>>["prestadores"]
  >([])
  const [q, setQ] = useState("")

  useEffect(() => {
    getMyNetwork()
      .then((n) => setItems(n.prestadores))
      .catch((e) => toast.error("Erro", { description: e.message }))
  }, [])

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return items
    return items.filter((p) => p.email.toLowerCase().includes(s))
  }, [items, q])

  return (
    <>
      <PanelTopBar
        title={`${items.length} indicados`}
        subtitle="Prestadores da sua rede"
        actions={
          <div className="flex gap-2.5">
            <Input
              placeholder="Buscar prestador…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="w-full border-[#C5D4BE] bg-white sm:w-48"
            />
            <Link
              href="/gerente/convidar"
              className="rounded-[10px] bg-brand px-4 py-2.5 text-sm font-bold text-ink"
            >
              Convidar
            </Link>
          </div>
        }
      />

      <PanelSurface className="overflow-hidden">
        <table className="hidden w-full text-sm lg:table">
          <thead className="bg-[#EFF4EA]/80 text-left text-[10px] font-bold uppercase tracking-[0.12em] text-[#7A8C7C]">
            <tr>
              <th className="px-5 py-3.5">Prestador</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5">Jobs pagos</th>
              <th className="px-5 py-3.5">Sua comissão</th>
              <th className="px-5 py-3.5">Desde</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.id} className="border-t border-[#D0DCC8] hover:bg-[#EFF4EA]/50">
                <td className="px-5 py-4">
                  <Link href={`/gerente/indicados/${p.id}`} className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#DBE6D2] text-xs font-bold">
                      {initialsFromEmail(p.email)}
                    </span>
                    <span className="font-medium hover:underline">{p.email}</span>
                  </Link>
                </td>
                <td className="px-5 py-4">
                  <span
                    className={cn(
                      "rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                      p.status === "ativo"
                        ? "bg-[#E8F5EF] text-forest"
                        : "bg-[#EDE8E0] text-[#7A8C7C]"
                    )}
                  >
                    {p.status === "ativo" ? "Ativo" : "Indicado"}
                  </span>
                </td>
                <td className="px-5 py-4 tabular-nums">{p.paid_jobs ?? 0}</td>
                <td className="px-5 py-4 font-semibold tabular-nums text-forest">
                  {brl(p.commission_brl)}
                </td>
                <td className="px-5 py-4 text-[#7A8C7C]">
                  {p.created_at ? new Date(p.created_at).toLocaleDateString("pt-BR") : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <PanelCompactList>
          {filtered.map((p) => (
            <PanelCompactRow
              key={p.id}
              href={`/gerente/indicados/${p.id}`}
              avatar={initialsFromEmail(p.email)}
              title={p.email}
              meta={`${p.status === "ativo" ? "Ativo" : "Indicado"} · ${p.paid_jobs ?? 0} serviços`}
              right={brl(p.commission_brl)}
              subRight={
                p.created_at ? new Date(p.created_at).toLocaleDateString("pt-BR") : undefined
              }
            />
          ))}
        </PanelCompactList>

        {filtered.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-[#7A8C7C]">
            Nenhum indicado encontrado.
          </p>
        )}
      </PanelSurface>
    </>
  )
}
