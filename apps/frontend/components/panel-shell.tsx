"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  useEffect,
  useState,
  type ReactNode,
} from "react"
import { useAuth } from "@/lib/contexts/auth-context"
import { getMyInvite, getMyReferralCode } from "@/lib/api/services"
import { cn } from "@/lib/utils"
import { toast } from "@/lib/utils/toast"
import {
  Banknote,
  CreditCard,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MessageSquareWarning,
  Package,
  ShieldCheck,
  Tags,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react"

export type NavItem = { href: string; label: string; badge?: number }

type PanelShellProps = {
  children: ReactNode
  role: "GERENTE" | "ADMIN"
  nav: NavItem[]
}

const NAV_ICONS: Record<string, LucideIcon> = {
  "/gerente": LayoutDashboard,
  "/gerente/indicados": Users,
  "/gerente/comissoes": Wallet,
  "/gerente/carteira": Banknote,
  "/gerente/convidar": Users,
  "/admin": LayoutDashboard,
  "/admin/pedidos": Package,
  "/admin/usuarios": Users,
  "/admin/verificacao": ShieldCheck,
  "/admin/chamados": MessageSquareWarning,
  "/admin/saques": Banknote,
  "/admin/cidades": MapPin,
  "/admin/categorias": Tags,
  "/admin/gateways": CreditCard,
}

export function brl(value: string | number | null | undefined) {
  const n = Number(value ?? 0)
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
}

export function initialsFromEmail(email?: string | null) {
  if (!email) return "??"
  const local = email.split("@")[0] || email
  const parts = local.split(/[._-]+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return local.slice(0, 2).toUpperCase()
}

export function RoleBadge({ role }: { role?: string | null }) {
  const r = (role || "").toUpperCase()
  if (r === "GERENTE") {
    return (
      <span className="inline-flex rounded-md bg-[#E8F5EF] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-forest">
        Gerente
      </span>
    )
  }
  if (r === "PRESTADOR") {
    return (
      <span className="inline-flex rounded-md bg-brand px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink">
        Prestador
      </span>
    )
  }
  if (r === "CONTRATANTE") {
    return (
      <span className="inline-flex rounded-md bg-[#EDE8E0] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink/70">
        Contratante
      </span>
    )
  }
  if (r === "ADMIN") {
    return (
      <span className="inline-flex rounded-md bg-ink px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-cream">
        Admin
      </span>
    )
  }
  return (
    <span className="inline-flex rounded-md bg-[#EDE8E0] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink/70">
      {role || "—"}
    </span>
  )
}

export function StatusPill({
  label,
  tone = "ok",
}: {
  label: string
  tone?: "ok" | "warn" | "off"
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em]",
        tone === "ok" && "bg-[#E8F5EF] text-forest",
        tone === "warn" && "bg-[#FFF0E8] text-brand",
        tone === "off" && "bg-[#EDE8E0] text-[#7A8C7C]"
      )}
    >
      {label}
    </span>
  )
}

export function PanelTopBar({
  title,
  subtitle,
  actions,
}: {
  title: string
  subtitle?: string
  actions?: ReactNode
}) {
  return (
    <>
      <header className="mb-6 hidden flex-wrap items-end justify-between gap-4 lg:flex">
        <div className="min-w-0">
          <h1 className="font-display text-[28px] font-black tracking-tight text-ink lg:text-[32px]">
            {title}
          </h1>
          {subtitle ? <p className="mt-1 text-sm text-[#7A8C7C]">{subtitle}</p> : null}
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </header>
      {actions ? (
        <div className="mb-4 flex w-full flex-wrap items-center gap-2 lg:hidden">{actions}</div>
      ) : null}
    </>
  )
}

export function PanelSurface({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <section
      className={cn(
        "rounded-[16px] border border-[#D0DCC8] bg-[#FFFFFF] shadow-[0_1px_0_rgba(22,19,15,0.04)]",
        className
      )}
    >
      {children}
    </section>
  )
}

/** Lista compacta mobile/tablet; esconde no desktop (use junto com tabela `hidden lg:table`). */
export function PanelCompactList({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn("divide-y divide-[#EAF1E4] lg:hidden", className)}>{children}</div>
  )
}

export function PanelCompactRow({
  href,
  onClick,
  avatar,
  title,
  meta,
  right,
  subRight,
}: {
  href?: string
  onClick?: () => void
  avatar: string
  title: string
  meta?: string
  right?: ReactNode
  subRight?: string
}) {
  const inner = (
    <>
      <span className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[11px] border border-[#DCE6D4] bg-[#DDE8D6] font-display text-[13px] font-extrabold">
        {avatar}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold tracking-tight text-ink">
          {title}
        </span>
        {meta ? (
          <span className="mt-0.5 block truncate text-xs text-[#7A8C7C]">{meta}</span>
        ) : null}
      </span>
      {(right != null || subRight) && (
        <span className="shrink-0 text-right">
          {right != null ? (
            <span className="block font-display text-[15px] font-extrabold tracking-tight">
              {right}
            </span>
          ) : null}
          {subRight ? <span className="mt-0.5 block text-[11px] text-[#7A8C7C]">{subRight}</span> : null}
        </span>
      )}
      <span className="shrink-0 text-[17px] text-[#A8BAA6]" aria-hidden>
        ›
      </span>
    </>
  )

  const cls =
    "flex min-h-11 items-center gap-3 px-3.5 py-3 transition hover:bg-[#EFF4EA]/60 active:bg-[#FCF3D9]"

  if (href) {
    return (
      <Link href={href} className={cls}>
        {inner}
      </Link>
    )
  }
  return (
    <button type="button" onClick={onClick} className={cn(cls, "w-full text-left")}>
      {inner}
    </button>
  )
}

/** Detalhe: bottom sheet no mobile, painel lateral no tablet (≥768). */
export function PanelDetailSheet({
  open,
  onClose,
  title,
  meta,
  children,
  actions,
}: {
  open: boolean
  onClose: () => void
  title: string
  meta?: string
  children: ReactNode
  actions?: ReactNode
}) {
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <button
        type="button"
        aria-label="Fechar"
        className="absolute inset-0 bg-ink/45"
        onClick={onClose}
      />
      <div
        className={cn(
          "absolute z-10 flex flex-col gap-3 bg-white shadow-[-18px_0_44px_rgba(16,37,26,0.12)]",
          /* mobile: bottom sheet */
          "inset-x-0 bottom-0 max-h-[85dvh] rounded-t-[22px] border-t-2 border-ink p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]",
          /* tablet: side panel */
          "md:inset-y-0 md:left-auto md:right-0 md:w-[340px] md:max-h-none md:rounded-none md:border-l md:border-t-0 md:border-ink md:p-[22px]"
        )}
      >
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-extrabold tracking-tight text-ink">{title}</h2>
            {meta ? <p className="mt-0.5 text-xs text-[#7A8C7C]">{meta}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#DCE6D4] text-ink"
            aria-label="Fechar detalhe"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        {actions ? <div className="flex flex-col gap-2 pt-1">{actions}</div> : null}
      </div>
    </div>
  )
}

function isNavActive(pathname: string, href: string) {
  return (
    pathname === href ||
    (href !== "/gerente" && href !== "/admin" && pathname.startsWith(href))
  )
}

function navTitle(pathname: string, nav: NavItem[], role: "GERENTE" | "ADMIN") {
  const exact = nav.find((n) => pathname === n.href)
  if (exact) return exact.label
  const nested = [...nav]
    .sort((a, b) => b.href.length - a.href.length)
    .find((n) => n.href !== "/gerente" && n.href !== "/admin" && pathname.startsWith(n.href))
  if (nested) return nested.label
  if (pathname.startsWith("/gerente/convidar")) return "Convidar prestador"
  if (pathname.startsWith("/admin/pedidos/")) return "Pedido"
  if (pathname.startsWith("/gerente/indicados/")) return "Indicado"
  return role === "ADMIN" ? "Admin" : "Gerente"
}

export function PanelShell({ children, role, nav }: PanelShellProps) {
  const { user, logout, isLoading } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const [code, setCode] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)

  useEffect(() => {
    setDrawerOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!drawerOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [drawerOpen])

  useEffect(() => {
    if (isLoading) return
    if (!user) {
      router.replace("/login")
      return
    }
    if (user.must_change_password) {
      router.replace("/nova-senha")
      return
    }
    if (role === "GERENTE" && user.role !== "GERENTE") {
      router.replace(user.role === "ADMIN" ? "/admin" : "/login")
      return
    }
    if (role === "ADMIN" && user.role !== "ADMIN") {
      router.replace(user.role === "GERENTE" ? "/gerente" : "/login")
    }
  }, [user, isLoading, role, router])

  useEffect(() => {
    if (role !== "GERENTE" || !user) return
    if (user.role !== "GERENTE") return
    getMyReferralCode()
      .then((r) => setCode(r.code))
      .catch(() => setCode(null))
  }, [role, user])

  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream text-muted-foreground">
        Carregando…
      </div>
    )
  }

  const home = role === "ADMIN" ? "/admin" : "/gerente"
  const initials = initialsFromEmail(user.email)
  const title = navTitle(pathname, nav, role)
  const kicker =
    role === "ADMIN"
      ? "Admin · operação"
      : code
        ? `Gerente · ${code}`
        : "Gerente · Foz do Iguaçu"

  const renderNavLinks = (opts?: { collapsed?: boolean; onNavigate?: () => void }) =>
    nav.map((item) => {
      const active = isNavActive(pathname, item.href)
      const Icon = NAV_ICONS[item.href] || LayoutDashboard
      if (opts?.collapsed) {
        return (
          <Link
            key={item.href}
            href={item.href}
            title={item.label}
            onClick={opts.onNavigate}
            className={cn(
              "relative flex h-11 w-11 items-center justify-center rounded-[11px] transition",
              active ? "bg-brand text-ink" : "text-cream/70 hover:bg-cream/10 hover:text-cream"
            )}
          >
            <Icon className="h-5 w-5" strokeWidth={2.25} />
            {item.badge && item.badge > 0 ? (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E11D48] px-1 text-[9px] font-bold text-white">
                {item.badge > 9 ? "9+" : item.badge}
              </span>
            ) : null}
          </Link>
        )
      }
      return (
        <Link
          key={item.href}
          href={item.href}
          onClick={opts?.onNavigate}
          className={cn(
            "flex min-h-11 items-center justify-between rounded-[9px] px-3 py-2.5 text-sm transition",
            active
              ? "bg-brand font-bold text-ink"
              : "font-medium text-cream/70 hover:bg-cream/10 hover:text-cream"
          )}
        >
          <span className="flex items-center gap-2.5">
            <Icon className="h-4 w-4 shrink-0 opacity-80" strokeWidth={2.25} />
            {item.label}
          </span>
          {item.badge && item.badge > 0 ? (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#E11D48] px-1.5 text-[10px] font-bold text-white">
              {item.badge}
            </span>
          ) : null}
        </Link>
      )
    })

  const sidebarFooter = (
    <>
      {role === "GERENTE" && (
        <div className="rounded-xl bg-cream/10 p-3.5">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-brand">
            Seu código
          </p>
          <p className="font-display text-xl font-black tracking-[0.16em]">{code || "…"}</p>
          <button
            type="button"
            className="mt-2 block min-h-11 text-left text-xs text-cream/65 hover:text-cream"
            onClick={async () => {
              try {
                const inv = await getMyInvite()
                const link =
                  inv.message.match(/https?:\/\/\S+/)?.[0] ||
                  `${typeof window !== "undefined" ? window.location.origin : ""}/entrar?codigo=${inv.code}`
                await navigator.clipboard.writeText(link)
                toast.success("Link copiado")
              } catch (e) {
                toast.error("Erro", {
                  description: e instanceof Error ? e.message : "Não foi possível copiar",
                })
              }
            }}
          >
            Copiar link ↗
          </button>
        </div>
      )}

      <div className="flex items-center gap-2.5 border-t border-white/10 pt-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-cream/15 text-[13px] font-bold">
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold">{user.email?.split("@")[0]}</p>
          <p className="truncate text-[11px] text-cream/55">{user.email}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={async () => {
          await logout()
          router.replace("/login")
        }}
        className="flex min-h-11 items-center gap-2 px-1 text-sm text-cream/65 hover:text-cream"
      >
        <LogOut className="h-4 w-4" />
        Sair
      </button>
    </>
  )

  return (
    <div className="flex min-h-screen bg-cream text-ink">
      {/* Desktop sidebar ≥1024 */}
      <aside className="hidden w-[236px] shrink-0 flex-col gap-6 bg-ink px-[18px] py-[22px] text-cream lg:flex">
        <Link href={home} className="flex items-center gap-2.5 px-1">
          <span className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] bg-brand font-display text-[17px] font-black text-ink">
            R
          </span>
          <span className="font-display text-base font-extrabold tracking-tight">Resolveaí</span>
        </Link>

        <nav className="flex flex-1 flex-col gap-0.5">
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-cream/40">
            {role === "ADMIN" ? "Admin" : "Gerente"}
          </p>
          {renderNavLinks()}
        </nav>

        {sidebarFooter}
      </aside>

      {/* Tablet icon rail 768–1023 */}
      <aside className="hidden w-[72px] shrink-0 flex-col items-center gap-3 bg-ink px-2 py-4 text-cream md:flex lg:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="flex h-11 w-11 items-center justify-center rounded-[11px] bg-brand font-display text-lg font-black text-ink"
          aria-label="Abrir menu"
        >
          R
        </button>
        <nav className="flex flex-1 flex-col items-center gap-1.5 pt-2">
          {renderNavLinks({ collapsed: true })}
        </nav>
        <button
          type="button"
          onClick={async () => {
            await logout()
            router.replace("/login")
          }}
          className="flex h-11 w-11 items-center justify-center rounded-[11px] text-cream/65 hover:bg-cream/10 hover:text-cream"
          aria-label="Sair"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </aside>

      {/* Mobile/tablet drawer */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-ink/45"
            aria-label="Fechar menu"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 z-10 flex w-[274px] max-w-[85vw] flex-col gap-[22px] bg-ink px-4 py-5 text-cream shadow-[16px_0_44px_rgba(16,37,26,0.4)]">
            <div className="flex items-center gap-2.5">
              <span className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] bg-brand font-display text-[17px] font-black text-ink">
                R
              </span>
              <span className="font-display text-base font-extrabold tracking-tight">Resolveaí</span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="ml-auto flex h-11 w-11 items-center justify-center rounded-xl text-cream/65 hover:bg-cream/10 hover:text-cream"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto">
              {renderNavLinks({ onNavigate: () => setDrawerOpen(false) })}
            </nav>
            {sidebarFooter}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile + tablet topbar */}
        <header className="flex shrink-0 items-center gap-3 border-b border-[#DCE6D4] bg-white px-3 py-2.5 lg:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#DCE6D4] text-ink md:hidden"
            aria-label="Abrir menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#DCE6D4] text-ink md:flex lg:hidden"
            aria-label="Abrir menu completo"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7A8C7C]">
              {kicker}
            </p>
            <p className="font-display truncate text-[19px] font-extrabold tracking-tight text-ink">
              {title}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DCE6D4] bg-[#EFF4EA] text-[13px] font-bold">
            {initials}
          </div>
        </header>

        <div
          className="min-h-0 flex-1 overflow-auto p-4 md:p-6 lg:p-8"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(22,19,15,0.06) 1px, transparent 0)",
            backgroundSize: "18px 18px",
            backgroundColor: "#F5F8F1",
          }}
        >
          {children}
        </div>
      </div>
    </div>
  )
}
