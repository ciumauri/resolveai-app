"use client"

import { useEffect, useState } from "react"
import {
  PanelSurface,
  PanelTopBar,
  PanelCompactList,
  PanelCompactRow,
  PanelDetailSheet,
  RoleBadge,
  initialsFromEmail,
} from "@/components/panel-shell"
import {
  adminCreateGerente,
  adminGetPrestadorCategories,
  adminListCategories,
  adminListUsers,
  adminPatchUser,
  adminPromoteGerente,
  adminPutPrestadorCategories,
  adminRegenerateReferralCode,
  adminResetUserPassword,
  type AdminUser,
  type Category,
} from "@/lib/api/services"
import { downloadCsv } from "@/lib/csv"
import { toast } from "@/lib/utils/toast"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

const ROLES = ["", "CONTRATANTE", "PRESTADOR", "GERENTE", "ADMIN"] as const

export default function AdminUsuariosPage() {
  const [items, setItems] = useState<AdminUser[]>([])
  const [total, setTotal] = useState(0)
  const [role, setRole] = useState("")
  const [search, setSearch] = useState("")
  const [creating, setCreating] = useState(false)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [busy, setBusy] = useState(false)
  const [allCategories, setAllCategories] = useState<Category[]>([])
  const [catUser, setCatUser] = useState<AdminUser | null>(null)
  const [selectedCats, setSelectedCats] = useState<string[]>([])
  const [savingCats, setSavingCats] = useState(false)
  const [detail, setDetail] = useState<AdminUser | null>(null)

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
    adminListCategories()
      .then(setAllCategories)
      .catch(() => setAllCategories([]))
  }, [role])

  const refresh = async () => {
    await load({ role, search_email: search.trim() || undefined })
  }

  const openCategories = async (u: AdminUser) => {
    try {
      const ids = await adminGetPrestadorCategories(u.id)
      setSelectedCats(ids.map(String))
      setCatUser(u)
    } catch (e) {
      toast.error("Erro", { description: e instanceof Error ? e.message : "Falha" })
    }
  }

  return (
    <>
      <PanelTopBar
        title="Usuários"
        subtitle={`${total} cadastrados na plataforma`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="border-[#C5D4BE] bg-white"
              disabled={items.length === 0}
              onClick={() =>
                downloadCsv(
                  `usuarios-${new Date().toISOString().slice(0, 10)}.csv`,
                  ["id", "email", "papel", "codigo", "bloqueado", "criado_em"],
                  items.map((u) => [
                    u.id,
                    u.email,
                    u.role,
                    u.referral_code || "",
                    u.is_blocked ? "sim" : "nao",
                    u.created_at,
                  ])
                )
              }
            >
              Exportar CSV
            </Button>
            {creating ? null : (
              <Button className="bg-brand hover:bg-brand-hover" onClick={() => setCreating(true)}>
                + Novo gerente
              </Button>
            )}
          </div>
        }
      />

      {creating && (
        <form
          className="mb-4 flex flex-wrap items-end gap-2"
          onSubmit={async (e) => {
            e.preventDefault()
            setBusy(true)
            try {
              const u = await adminCreateGerente({ email: email.trim(), password })
              toast.success("Gerente criado", {
                description: u.referral_code ? `Código ${u.referral_code}` : undefined,
              })
              setEmail("")
              setPassword("")
              setCreating(false)
              await refresh()
            } catch (err) {
              toast.error("Erro", { description: err instanceof Error ? err.message : "Falha" })
            } finally {
              setBusy(false)
            }
          }}
        >
          <div className="space-y-1">
            <label className="text-xs font-medium text-[#7A8C7C]">E-mail</label>
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-56 border-[#C5D4BE] bg-white"
              autoFocus
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-[#7A8C7C]">Senha</label>
            <Input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-44 border-[#C5D4BE] bg-white"
            />
          </div>
          <Button type="submit" className="bg-brand hover:bg-brand-hover" disabled={busy}>
            {busy ? "Criando…" : "Criar gerente"}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="border-[#C5D4BE] bg-white"
            onClick={() => {
              setCreating(false)
              setEmail("")
              setPassword("")
            }}
          >
            Cancelar
          </Button>
        </form>
      )}

      {catUser && (
        <PanelSurface className="mb-4 space-y-3 p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-extrabold">Categorias · {catUser.email}</h2>
              <p className="text-xs text-[#7A8C7C]">
                Define em quais demandas o prestador entra no matching
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="border-[#C5D4BE] bg-white"
              onClick={() => setCatUser(null)}
            >
              Fechar
            </Button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {allCategories
              .filter((c) => c.active !== false)
              .map((c) => {
                const checked = selectedCats.includes(c.id)
                return (
                  <label
                    key={c.id}
                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#D0DCC8] bg-white px-3 py-2 text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedCats((prev) =>
                          checked ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                        )
                      }
                    />
                    <span>{c.name}</span>
                  </label>
                )
              })}
          </div>
          {allCategories.filter((c) => c.active !== false).length === 0 && (
            <p className="text-sm text-[#7A8C7C]">Nenhuma categoria ativa.</p>
          )}
          <Button
            className="bg-brand hover:bg-brand-hover"
            disabled={savingCats}
            onClick={async () => {
              setSavingCats(true)
              try {
                await adminPutPrestadorCategories(catUser.id, selectedCats)
                toast.success("Categorias atualizadas")
                setCatUser(null)
              } catch (e) {
                toast.error("Erro", { description: e instanceof Error ? e.message : "Falha" })
              } finally {
                setSavingCats(false)
              }
            }}
          >
            {savingCats ? "Salvando…" : "Salvar categorias"}
          </Button>
        </PanelSurface>
      )}

      <form
        className="mb-4 flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap"
        onSubmit={(e) => {
          e.preventDefault()
          refresh()
        }}
      >
        <Input
          placeholder="Buscar e-mail"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full min-w-0 border-[#C5D4BE] bg-white sm:max-w-xs"
        />
        <div className="flex min-w-0 gap-2">
          <select
            className="h-10 min-w-0 flex-1 rounded-md border border-[#C5D4BE] bg-white px-3 text-sm sm:flex-none"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            {ROLES.map((r) => (
              <option key={r || "all"} value={r}>
                {r || "Todos os papéis"}
              </option>
            ))}
          </select>
          <Button type="submit" variant="outline" className="shrink-0 border-[#C5D4BE] bg-white">
            Filtrar
          </Button>
        </div>
      </form>

      <PanelSurface className="min-w-0 overflow-hidden">
        <table className="hidden w-full text-sm lg:table">
          <thead className="bg-[#EFF4EA]/80 text-left text-[10px] font-bold uppercase tracking-[0.12em] text-[#7A8C7C]">
            <tr>
              <th className="px-5 py-3.5">Usuário</th>
              <th className="px-5 py-3.5">Papel</th>
              <th className="px-5 py-3.5">Código</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5">Criado</th>
              <th className="px-5 py-3.5">Ação</th>
            </tr>
          </thead>
          <tbody>
            {items.map((u) => (
              <tr key={u.id} className="border-t border-[#D0DCC8]">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#DBE6D2] text-xs font-bold">
                      {initialsFromEmail(u.email)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-medium">{u.email}</p>
                      {u.slug ? <p className="truncate text-xs text-[#7A8C7C]">@{u.slug}</p> : null}
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4">
                  <RoleBadge role={u.role} />
                </td>
                <td className="px-5 py-4">
                  {u.referral_code ? (
                    <span className="font-display text-sm font-bold tracking-wider">
                      {u.referral_code}
                    </span>
                  ) : (
                    <span className="text-[#7A8C7C]">—</span>
                  )}
                </td>
                <td className="px-5 py-4">
                  {u.is_blocked ? (
                    <span className="text-sm font-semibold text-brand">Bloqueado</span>
                  ) : (
                    <span className="text-sm font-semibold text-forest">Ativo</span>
                  )}
                </td>
                <td className="px-5 py-4 text-[#7A8C7C]">
                  {u.created_at ? new Date(u.created_at).toLocaleDateString("pt-BR") : "—"}
                </td>
                <td className="px-5 py-4">
                  <div className="flex flex-wrap gap-2">
                    <UserActionButtons
                      u={u}
                      openCategories={openCategories}
                      refresh={refresh}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <PanelCompactList>
          {items.map((u) => (
            <PanelCompactRow
              key={u.id}
              onClick={() => setDetail(u)}
              avatar={initialsFromEmail(u.email)}
              title={u.email}
              meta={[u.role, u.slug ? `@${u.slug}` : null].filter(Boolean).join(" · ")}
              right={u.is_blocked ? "Bloqueado" : "Ativo"}
              subRight={
                u.created_at
                  ? new Date(u.created_at).toLocaleDateString("pt-BR")
                  : undefined
              }
            />
          ))}
        </PanelCompactList>

        {items.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-[#7A8C7C]">Nenhum usuário encontrado.</p>
        )}
      </PanelSurface>

      <PanelDetailSheet
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail?.email || "Usuário"}
        meta={
          detail
            ? [
                detail.role,
                detail.is_blocked ? "Bloqueado" : "Ativo",
                detail.referral_code || null,
              ]
                .filter(Boolean)
                .join(" · ")
            : undefined
        }
        actions={
          detail ? (
            <UserActionButtons
              u={detail}
              openCategories={(u) => {
                setDetail(null)
                void openCategories(u)
              }}
              refresh={async () => {
                await refresh()
                setDetail(null)
              }}
              stacked
            />
          ) : null
        }
      >
        {detail ? (
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-3 border-b border-[#EAF1E4] pb-2">
              <dt className="shrink-0 text-[#7A8C7C]">E-mail</dt>
              <dd className="min-w-0 break-all text-right font-medium">{detail.email}</dd>
            </div>
            {detail.slug ? (
              <div className="flex justify-between gap-3 border-b border-[#EAF1E4] pb-2">
                <dt className="text-[#7A8C7C]">Slug</dt>
                <dd className="font-medium">@{detail.slug}</dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-3 border-b border-[#EAF1E4] pb-2">
              <dt className="text-[#7A8C7C]">Papel</dt>
              <dd>
                <RoleBadge role={detail.role} />
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-[#EAF1E4] pb-2">
              <dt className="text-[#7A8C7C]">Código</dt>
              <dd className="font-display font-bold tracking-wider">
                {detail.referral_code || "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-[#EAF1E4] pb-2">
              <dt className="text-[#7A8C7C]">Criado</dt>
              <dd>
                {detail.created_at
                  ? new Date(detail.created_at).toLocaleDateString("pt-BR")
                  : "—"}
              </dd>
            </div>
          </dl>
        ) : null}
      </PanelDetailSheet>
    </>
  )
}

function UserActionButtons({
  u,
  openCategories,
  refresh,
  stacked = false,
}: {
  u: AdminUser
  openCategories: (u: AdminUser) => void
  refresh: () => void | Promise<void>
  stacked?: boolean
}) {
  const wrap = stacked ? "flex w-full flex-col gap-2" : "contents"
  const btn = stacked ? "min-h-11 w-full" : ""

  return (
    <div className={wrap}>
      <Button
        size={stacked ? "md" : "sm"}
        variant="outline"
        className={cn("border-[#C5D4BE] bg-white", btn)}
        onClick={async () => {
          if (
            !confirm(
              `Resetar senha de ${u.email} para 123456?\nNo próximo login a pessoa será obrigada a criar uma nova senha.`
            )
          ) {
            return
          }
          try {
            const res = await adminResetUserPassword(u.id)
            toast.success("Senha resetada para 123456", {
              description: `${res.email} deve trocar no primeiro acesso.`,
            })
          } catch (e) {
            toast.error("Erro", {
              description: e instanceof Error ? e.message : "Falha",
            })
          }
        }}
      >
        Resetar senha
      </Button>
      {(u.role === "PRESTADOR" || u.role === "GERENTE") && (
        <Button
          size={stacked ? "md" : "sm"}
          variant="outline"
          className={cn("border-[#C5D4BE] bg-white", btn)}
          onClick={() => openCategories(u)}
        >
          Categorias
        </Button>
      )}
      {(u.role === "CONTRATANTE" || u.role === "PRESTADOR") && (
        <Button
          size={stacked ? "md" : "sm"}
          className={cn("bg-forest hover:bg-forest/90", btn)}
          onClick={async () => {
            if (
              !confirm(
                `Promover ${u.email} a gerente? Libera o painel web /gerente sem remover capacidade de prestar.`
              )
            )
              return
            try {
              const updated = await adminPromoteGerente(u.id)
              toast.success("Promovido a gerente", {
                description: updated.referral_code
                  ? `Código ${updated.referral_code}`
                  : undefined,
              })
              await refresh()
            } catch (e) {
              toast.error("Erro", {
                description: e instanceof Error ? e.message : "Falha",
              })
            }
          }}
        >
          Promover
        </Button>
      )}
      {(u.role === "GERENTE" || u.role === "PRESTADOR") && (
        <Button
          size={stacked ? "md" : "sm"}
          variant="outline"
          className={cn("border-[#C5D4BE] bg-white", btn)}
          onClick={async () => {
            if (
              !confirm(
                "Regenerar código? O código atual deixa de valer. Indicados já cadastrados não mudam."
              )
            ) {
              return
            }
            try {
              const updated = await adminRegenerateReferralCode(u.id)
              toast.success("Código regenerado", {
                description: updated.referral_code || undefined,
              })
              await refresh()
            } catch (e) {
              toast.error("Erro", {
                description: e instanceof Error ? e.message : "Falha",
              })
            }
          }}
        >
          Regenerar código
        </Button>
      )}
      {u.role !== "ADMIN" && (
        <Button
          size={stacked ? "md" : "sm"}
          variant="outline"
          className={cn("border-[#C5D4BE] bg-white", btn)}
          onClick={async () => {
            try {
              await adminPatchUser(u.id, {
                is_blocked: !u.is_blocked,
                block_reason: !u.is_blocked ? "Bloqueado pelo admin" : null,
              })
              toast.success(u.is_blocked ? "Desbloqueado" : "Bloqueado")
              await refresh()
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
    </div>
  )
}
