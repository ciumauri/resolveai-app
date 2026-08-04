"use client"

import { useEffect, useState } from "react"
import { PanelTopBar } from "@/components/panel-shell"
import {
  adminCreateCategory,
  adminListCategories,
  adminPatchCategory,
  type Category,
} from "@/lib/api/services"
import { toast } from "@/lib/utils/toast"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export default function AdminCategoriasPage() {
  const [items, setItems] = useState<Category[]>([])
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")

  const load = () =>
    adminListCategories()
      .then(setItems)
      .catch((e) => toast.error("Erro", { description: e.message }))

  useEffect(() => {
    load()
  }, [])

  return (
    <>
      <PanelTopBar title="Categorias" subtitle="Tipos de serviço" />

      <form
        className="mb-4 flex flex-wrap gap-2"
        onSubmit={async (e) => {
          e.preventDefault()
          try {
            await adminCreateCategory({ name, description: description || undefined })
            setName("")
            setDescription("")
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
          className="max-w-xs"
        />
        <Input
          placeholder="Descrição (opcional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="max-w-sm"
        />
        <Button type="submit" className="bg-brand hover:bg-brand-hover">
          Adicionar
        </Button>
      </form>

      <section className="resolve-card !rounded-[14px] overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[#F7F3EC] text-left text-[11px] font-bold uppercase tracking-wider text-[#8A827A]">
            <tr>
              <th className="px-5 py-3">Nome</th>
              <th className="px-5 py-3">Slug</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody>
            {items.map((c) => (
              <tr key={c.id} className="border-t border-[#E0D9CD]">
                <td className="px-5 py-3.5">
                  <p className="font-medium">{c.name}</p>
                  {c.description && (
                    <p className="text-xs text-[#8A827A]">{c.description}</p>
                  )}
                </td>
                <td className="px-5 py-3.5 text-[#8A827A]">{c.slug}</td>
                <td className="px-5 py-3.5">{c.active ? "Ativa" : "Inativa"}</td>
                <td className="px-5 py-3.5">
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-ink"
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
                  >
                    {c.active ? "Desativar" : "Ativar"}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  )
}
