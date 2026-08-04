"use client"

import { useEffect, useState } from "react"
import { PanelTopBar } from "@/components/panel-shell"
import { adminCreateCity, adminListCities, adminPatchCity, type City } from "@/lib/api/services"
import { toast } from "@/lib/utils/toast"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export default function AdminCidadesPage() {
  const [items, setItems] = useState<City[]>([])
  const [name, setName] = useState("")

  const load = () =>
    adminListCities()
      .then(setItems)
      .catch((e) => toast.error("Erro", { description: e.message }))

  useEffect(() => {
    load()
  }, [])

  return (
    <>
      <PanelTopBar title="Cidades" subtitle="Catálogo ativo" />

      <form
        className="mb-4 flex flex-wrap gap-2"
        onSubmit={async (e) => {
          e.preventDefault()
          try {
            await adminCreateCity({ name })
            setName("")
            toast.success("Cidade criada")
            await load()
          } catch (err) {
            toast.error("Erro", { description: err instanceof Error ? err.message : "Falha" })
          }
        }}
      >
        <Input
          placeholder="Nova cidade"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          className="max-w-xs"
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
                <td className="px-5 py-3.5 font-medium">{c.name}</td>
                <td className="px-5 py-3.5 text-[#8A827A]">{c.slug}</td>
                <td className="px-5 py-3.5">{c.active ? "Ativa" : "Inativa"}</td>
                <td className="px-5 py-3.5">
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-ink"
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
