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
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState("")
  const [editDescription, setEditDescription] = useState("")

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
            className="max-w-xs border-[#C5D4BE] bg-white"
            autoFocus
          />
          <Input
            placeholder="Descrição (opcional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="max-w-sm border-[#C5D4BE] bg-white"
          />
          <Button type="submit" className="bg-brand hover:bg-brand-hover">
            Criar
          </Button>
          <Button
            type="button"
            variant="outline"
            className="border-[#C5D4BE] bg-white"
            onClick={() => setCreating(false)}
          >
            Cancelar
          </Button>
        </form>
      )}

      <PanelSurface className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((c) => (
          <div
            key={c.id}
            className="flex flex-col gap-3 rounded-[12px] border border-[#D0DCC8] bg-white p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#DBE6D2] text-xs font-bold uppercase">
                {c.name.slice(0, 2)}
              </span>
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

            {editingId === c.id ? (
              <form
                className="space-y-2"
                onSubmit={async (e) => {
                  e.preventDefault()
                  try {
                    await adminPatchCategory(c.id, {
                      name: editName.trim(),
                      description: editDescription.trim() || null,
                    })
                    toast.success("Categoria atualizada")
                    setEditingId(null)
                    await load()
                  } catch (err) {
                    toast.error("Erro", {
                      description: err instanceof Error ? err.message : "Falha",
                    })
                  }
                }}
              >
                <Input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                  className="border-[#C5D4BE] bg-white"
                />
                <Input
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  placeholder="Descrição"
                  className="border-[#C5D4BE] bg-white"
                />
                <div className="flex gap-2">
                  <Button type="submit" size="sm" className="bg-brand hover:bg-brand-hover">
                    Salvar
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="border-[#C5D4BE] bg-white"
                    onClick={() => setEditingId(null)}
                  >
                    Cancelar
                  </Button>
                </div>
              </form>
            ) : (
              <>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display font-extrabold">{c.name}</p>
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
                  <p className="mt-1 text-xs text-[#7A8C7C]">
                    {c.slug}
                    {c.description ? ` · ${c.description}` : ""}
                  </p>
                </div>
                <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#EFEAE1] pt-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#7A8C7C]">
                      Prestadores
                    </p>
                    <p className="font-semibold tabular-nums">{c.prestadores_count ?? 0}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-[#C5D4BE] bg-white"
                    onClick={() => {
                      setEditingId(c.id)
                      setEditName(c.name)
                      setEditDescription(c.description || "")
                    }}
                  >
                    Editar
                  </Button>
                </div>
              </>
            )}
          </div>
        ))}
        {items.length === 0 && (
          <p className="col-span-full py-8 text-center text-sm text-[#7A8C7C]">
            Nenhuma categoria.
          </p>
        )}
      </PanelSurface>
    </>
  )
}
