"use client"

import { useEffect, useState } from "react"
import { PanelSurface, PanelTopBar } from "@/components/panel-shell"
import {
  adminCreateCategory,
  adminListCategories,
  adminPatchCategory,
  type Category,
} from "@/lib/api/services"
import { toast } from "@/lib/utils/toast"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

export default function AdminCategoriasPage() {
  const [items, setItems] = useState<Category[]>([])
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [creating, setCreating] = useState(false)

  const load = () =>
    adminListCategories()
      .then(setItems)
      .catch((e) => toast.error("Erro", { description: e.message }))

  useEffect(() => {
    load()
  }, [])

  return (
    <>
      <PanelTopBar
        title="Categorias"
        subtitle="Tipos de serviço disponíveis para pedidos"
        actions={
          creating ? null : (
            <Button className="bg-brand hover:bg-brand-hover" onClick={() => setCreating(true)}>
              + Nova categoria
            </Button>
          )
        }
      />

      {creating && (
        <form
          className="mb-4 flex flex-wrap gap-2"
          onSubmit={async (e) => {
            e.preventDefault()
            try {
              await adminCreateCategory({ name, description: description || undefined })
              setName("")
              setDescription("")
              setCreating(false)
              toast.success("Categoria criada")
              await load()
            } catch (err) {
              toast.error("Erro", { description: err instanceof Error ? err.message : "Falha" })
            }
          }}
        >
          <Input
            placeholder="Nome"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="max-w-xs border-[#D4CDC2] bg-white"
            autoFocus
          />
          <Input
            placeholder="Descrição (opcional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="max-w-sm border-[#D4CDC2] bg-white"
          />
          <Button type="submit" className="bg-brand hover:bg-brand-hover">
            Criar
          </Button>
          <Button
            type="button"
            variant="outline"
            className="border-[#D4CDC2] bg-white"
            onClick={() => setCreating(false)}
          >
            Cancelar
          </Button>
        </form>
      )}

      <PanelSurface className="space-y-3 p-4">
        {items.map((c) => (
          <div
            key={c.id}
            className="flex flex-wrap items-center gap-4 rounded-[12px] border border-[#E0D9CD] bg-white px-4 py-3.5"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-display font-extrabold">{c.name}</p>
                <span
                  className={cn(
                    "rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                    c.active
                      ? "border-forest/40 text-forest"
                      : "border-transparent bg-[#EDE8E0] text-[#8A827A]"
                  )}
                >
                  {c.active ? "Ativa" : "Inativa"}
                </span>
              </div>
              <p className="text-xs text-[#8A827A]">
                {c.slug}
                {c.description ? ` · ${c.description}` : ""}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={c.active}
              onClick={async () => {
                try {
                  await adminPatchCategory(c.id, { active: !c.active })
                  await load()
                } catch (e) {
                  toast.error("Erro", {
                    description: e instanceof Error ? e.message : "Falha",
                  })
                }
              }}
              className={cn(
                "relative h-7 w-12 shrink-0 rounded-full transition",
                c.active ? "bg-forest" : "bg-[#D4CDC2]"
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
          <p className="py-8 text-center text-sm text-[#8A827A]">Nenhuma categoria.</p>
        )}
      </PanelSurface>
    </>
  )
}
