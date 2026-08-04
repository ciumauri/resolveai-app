"use client"

import { useEffect, useState } from "react"
import {
  PanelSurface,
  PanelTopBar,
  RoleBadge,
  initialsFromEmail,
} from "@/components/panel-shell"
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
      <PanelTopBar title="Usuários" subtitle={`${total} cadastrados na plataforma`} />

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
          className="max-w-xs border-[#D4CDC2] bg-white"
        />
        <select
          className="flex h-10 rounded-md border border-[#D4CDC2] bg-white px-3 text-sm"
          value={role}
          onChange={(e) => setRole(e.target.value)}
        >
          {ROLES.map((r) => (
            <option key={r || "all"} value={r}>
              {r || "Todos os papéis"}
            </option>
          ))}
        </select>
        <Button type="submit" variant="outline" className="border-[#D4CDC2] bg-white">
          Filtrar
        </Button>
      </form>

      <PanelSurface className="overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[#F7F3EC]/80 text-left text-[10px] font-bold uppercase tracking-[0.12em] text-[#8A827A]">
            <tr>
              <th className="px-5 py-3.5">Usuário</th>
              <th className="px-5 py-3.5">Papel</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5">Criado</th>
              <th className="px-5 py-3.5">Ação</th>
            </tr>
          </thead>
          <tbody>
            {items.map((u) => (
              <tr key={u.id} className="border-t border-[#E0D9CD]">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E7E2D9] text-xs font-bold">
                      {initialsFromEmail(u.email)}
                    </span>
                    <div>
                      <p className="font-medium">{u.email}</p>
                      {u.slug ? <p className="text-xs text-[#8A827A]">@{u.slug}</p> : null}
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4">
                  <RoleBadge role={u.role} />
                </td>
                <td className="px-5 py-4">
                  {u.is_blocked ? (
                    <span className="text-sm font-semibold text-brand">Bloqueado</span>
                  ) : (
                    <span className="text-sm font-semibold text-forest">Ativo</span>
                  )}
                </td>
                <td className="px-5 py-4 text-[#8A827A]">
                  {u.created_at ? new Date(u.created_at).toLocaleDateString("pt-BR") : "—"}
                </td>
                <td className="px-5 py-4">
                  {u.role !== "ADMIN" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-[#D4CDC2] bg-white"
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
          <p className="px-5 py-10 text-center text-sm text-[#8A827A]">Nenhum usuário encontrado.</p>
        )}
      </PanelSurface>
    </>
  )
}
