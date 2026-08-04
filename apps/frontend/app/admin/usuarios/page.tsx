"use client"

import { useEffect, useState } from "react"
import { PanelTopBar } from "@/components/panel-shell"
import { adminListUsers, adminPatchUser } from "@/lib/api/services"
import { toast } from "@/lib/utils/toast"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

const ROLES = ["", "CONTRATANTE", "PRESTADOR", "GERENTE", "ADMIN"] as const

export default function AdminUsuariosPage() {
  const [items, setItems] = useState<Awaited<ReturnType<typeof adminListUsers>>["items"]>([])
  const [total, setTotal] = useState(0)
  const [role, setRole] = useState("")
  const [search, setSearch] = useState("")

  const load = (opts?: { role?: string; search_email?: string }) =>
    adminListUsers({
      role: opts?.role || undefined,
      search_email: opts?.search_email || undefined,
    })
      .then((r) => {
        setItems(r.items)
        setTotal(r.total)
      })
      .catch((e) => toast.error("Erro", { description: e.message }))

  useEffect(() => {
    load({ role })
  }, [role])

  return (
    <>
      <PanelTopBar title="Usuários" subtitle={`${total} cadastrados`} />

      <form
        className="mb-4 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          load({ role, search_email: search.trim() || undefined })
        }}
      >
        <Input
          placeholder="Buscar e-mail"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <select
          className="flex h-10 rounded-md border border-ink/20 bg-background px-3 text-sm"
          value={role}
          onChange={(e) => setRole(e.target.value)}
        >
          {ROLES.map((r) => (
            <option key={r || "all"} value={r}>
              {r || "Todos os papéis"}
            </option>
          ))}
        </select>
        <Button type="submit" variant="outline" className="border-ink">
          Filtrar
        </Button>
      </form>

      <section className="resolve-card !rounded-[14px] overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[#F7F3EC] text-left text-[11px] font-bold uppercase tracking-wider text-[#8A827A]">
            <tr>
              <th className="px-5 py-3">E-mail</th>
              <th className="px-5 py-3">Papel</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Criado</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody>
            {items.map((u) => (
              <tr key={u.id} className="border-t border-[#E0D9CD]">
                <td className="px-5 py-3.5">
                  <p className="font-medium">{u.email}</p>
                  {u.slug ? <p className="text-xs text-[#8A827A]">@{u.slug}</p> : null}
                </td>
                <td className="px-5 py-3.5">{u.role}</td>
                <td className="px-5 py-3.5">
                  {u.is_blocked ? (
                    <span className="text-brand">Bloqueado</span>
                  ) : (
                    <span className="text-forest">Ativo</span>
                  )}
                </td>
                <td className="px-5 py-3.5 text-[#8A827A]">
                  {u.created_at ? new Date(u.created_at).toLocaleDateString("pt-BR") : "—"}
                </td>
                <td className="px-5 py-3.5">
                  {u.role !== "ADMIN" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-ink"
                      onClick={async () => {
                        try {
                          await adminPatchUser(u.id, {
                            is_blocked: !u.is_blocked,
                            block_reason: !u.is_blocked ? "Bloqueado pelo admin" : null,
                          })
                          toast.success(u.is_blocked ? "Desbloqueado" : "Bloqueado")
                          await load({ role, search_email: search.trim() || undefined })
                        } catch (e) {
                          toast.error("Erro", {
                            description: e instanceof Error ? e.message : "Falha",
                          })
                        }
                      }}
                    >
                      {u.is_blocked ? "Desbloquear" : "Bloquear"}
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length === 0 && (
          <p className="px-5 py-8 text-sm text-[#8A827A]">Nenhum usuário encontrado.</p>
        )}
      </section>
    </>
  )
}
