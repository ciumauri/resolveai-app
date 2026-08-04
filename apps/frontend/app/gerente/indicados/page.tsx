"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { PanelTopBar } from "@/components/panel-shell"
import { getMyNetwork } from "@/lib/api/services"
import { toast } from "@/lib/utils/toast"
import { Input } from "@/components/ui/input"

export default function GerenteIndicadosPage() {
  const [items, setItems] = useState<
    Array<{ id: string; email: string; created_at?: string | null }>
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
        actions={
          <div className="flex gap-2.5">
            <Input
              placeholder="Buscar prestador…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="w-48 border-[#E0D9CD] bg-cream"
            />
            <Link
              href="/gerente/convidar"
              className="rounded-[10px] bg-brand px-4 py-2.5 text-sm font-bold text-white"
            >
              Convidar
            </Link>
          </div>
        }
      />

      <section className="resolve-card !rounded-[14px] overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[#F7F3EC] text-left text-[11px] font-bold uppercase tracking-wider text-[#8A827A]">
            <tr>
              <th className="px-5 py-3">Prestador</th>
              <th className="px-5 py-3">Desde</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.id} className="border-t border-[#E0D9CD]">
                <td className="px-5 py-3.5 font-medium">{p.email}</td>
                <td className="px-5 py-3.5 text-[#8A827A]">
                  {p.created_at ? new Date(p.created_at).toLocaleDateString("pt-BR") : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <p className="px-5 py-8 text-sm text-[#8A827A]">Nenhum indicado encontrado.</p>
        )}
      </section>
    </>
  )
}
