"use client"

import { useEffect, useState } from "react"
import { PanelSurface, PanelTopBar, brl } from "@/components/panel-shell"
import { adminCreateCity, adminListCities, adminPatchCity, type City } from "@/lib/api/services"
import { recentMonthOptions } from "@/lib/csv"
import { toast } from "@/lib/utils/toast"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

const MONTHS = recentMonthOptions(12)

function cityAbbr(city: City) {
  const parts = city.name.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0] + (parts[2]?.[0] || "")).toUpperCase()
  return city.slug.slice(0, 3).toUpperCase()
}

export default function AdminCidadesPage() {
  const [items, setItems] = useState<City[]>([])
  const [name, setName] = useState("")
  const [creating, setCreating] = useState(false)
  const [year, setYear] = useState(MONTHS[0].year)
  const [month, setMonth] = useState(MONTHS[0].month)

  const load = (y = year, m = month) =>
    adminListCities({ year: y, month: m })
      .then(setItems)
      .catch((e) => toast.error("Erro", { description: e.message }))

  useEffect(() => {
    load(year, month)
  }, [year, month])

  const periodKey = `${year}-${month}`
  const periodLabel =
    MONTHS.find((m) => m.year === year && m.month === month)?.label || `${month}/${year}`

  return (
    <>
      <PanelTopBar
        title="Cidades"
        subtitle={`Ativar uma cidade libera cadastro · GMV = ${periodLabel} (America/Sao_Paulo)`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              className="h-9 rounded-md border border-[#C5D4BE] bg-white px-2 text-sm capitalize"
              value={periodKey}
              onChange={(e) => {
                const [y, m] = e.target.value.split("-").map(Number)
                setYear(y)
                setMonth(m)
              }}
              aria-label="Mês do GMV"
            >
              {MONTHS.map((m) => (
                <option key={`${m.year}-${m.month}`} value={`${m.year}-${m.month}`}>
                  {m.label}
                </option>
              ))}
            </select>
            {creating ? null : (
              <Button className="bg-brand hover:bg-brand-hover" onClick={() => setCreating(true)}>
                + Nova cidade
              </Button>
            )}
          </div>
        }
      />

      {creating && (
        <form
          className="mb-4 flex flex-wrap items-center gap-2"
          onSubmit={async (e) => {
            e.preventDefault()
            try {
              await adminCreateCity({ name })
              setName("")
              setCreating(false)
              toast.success("Cidade criada")
              await load()
            } catch (err) {
              toast.error("Erro", { description: err instanceof Error ? err.message : "Falha" })
            }
          }}
        >
          <Input
            placeholder="Nome da cidade"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="max-w-xs border-[#C5D4BE] bg-white"
            autoFocus
          />
          <Button type="submit" className="bg-brand hover:bg-brand-hover">
            Criar
          </Button>
          <Button
            type="button"
            variant="outline"
            className="border-[#C5D4BE] bg-white"
            onClick={() => {
              setCreating(false)
              setName("")
            }}
          >
            Cancelar
          </Button>
        </form>
      )}

      <PanelSurface className="space-y-3 p-3 sm:p-4">
        {items.map((c) => (
          <div
            key={c.id}
            className="flex flex-col gap-3 rounded-[12px] border border-[#D0DCC8] bg-white p-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4 sm:px-4 sm:py-3.5"
          >
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <span
                className={cn(
                  "flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                  c.active ? "bg-ink text-cream" : "bg-[#DBE6D2] text-ink/70"
                )}
              >
                {cityAbbr(c)}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-display text-base font-extrabold">{c.name}</p>
                  <span
                    className={cn(
                      "rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                      c.active
                        ? "border-forest/40 text-forest"
                        : "border-transparent bg-[#EDE8E0] text-[#7A8C7C]"
                    )}
                  >
                    {c.active ? "Ativa" : "Inativa"}
                  </span>
                </div>
                <p className="truncate text-xs text-[#7A8C7C]">{c.slug}</p>
                <p className="mt-1 break-all text-xs text-ink/70">
                  Gerente: {c.manager_email || "— não vinculado —"}
                </p>
              </div>

            </div>

            <div className="grid w-full grid-cols-3 gap-2 text-center sm:w-auto sm:gap-6">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#7A8C7C]">
                  Prestadores
                </p>
                <p className="mt-0.5 font-semibold tabular-nums">{c.prestadores_count ?? 0}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#7A8C7C]">
                  Gerentes
                </p>
                <p className="mt-0.5 font-semibold tabular-nums">{c.gerentes_count ?? 0}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#7A8C7C]">
                  GMV mês
                </p>
                <p className="mt-0.5 font-semibold tabular-nums">
                  {c.active && Number(c.gmv_brl || 0) > 0 ? brl(c.gmv_brl) : "—"}
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={c.active}
              onClick={async () => {
                try {
                  await adminPatchCity(c.id, { active: !c.active })
                  await load()
                } catch (e) {
                  toast.error("Erro", {
                    description: e instanceof Error ? e.message : "Falha",
                  })
                }
              }}
              className={cn(
                "relative h-7 w-12 shrink-0 self-end rounded-full transition sm:ml-auto sm:self-center",
                c.active ? "bg-forest" : "bg-[#C5D4BE]"
              )}
            >
              <span
                className={cn(
                  "absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition",
                  c.active ? "left-[22px]" : "left-0.5"
                )}
              />
            </button>
          </div>
        ))}

        {items.length === 0 && (
          <p className="py-8 text-center text-sm text-[#7A8C7C]">Nenhuma cidade cadastrada.</p>
        )}

        <div className="rounded-[12px] border border-dashed border-[#C5D4BE] px-4 py-3 text-sm text-[#7A8C7C]">
          <span className="font-semibold text-ink">Fase 5 · multi-cidade</span>
          {" — "}
          Ativar a segunda praça não exige redeploy de schema.
        </div>
      </PanelSurface>
    </>
  )
}
