"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useState, type ReactNode } from "react"
import { useAuth } from "@/lib/contexts/auth-context"
import { getMyInvite, getMyReferralCode } from "@/lib/api/services"
import { cn } from "@/lib/utils"
import { LogOut } from "lucide-react"
import { toast } from "@/lib/utils/toast"

export type NavItem = { href: string; label: string; badge?: number }

type PanelShellProps = {
  children: ReactNode
  role: "GERENTE" | "ADMIN"
  nav: NavItem[]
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
      <span className="inline-flex rounded-md bg-brand px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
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
        tone === "off" && "bg-[#EDE8E0] text-[#8A827A]"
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
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="font-display text-[28px] font-black tracking-tight text-ink lg:text-[32px]">
          {title}
        </h1>
        {subtitle ? <p className="mt-1 text-sm text-[#8A827A]">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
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
        "rounded-[16px] border border-[#E0D9CD] bg-[#FBF8F3] shadow-[0_1px_0_rgba(22,19,15,0.04)]",
        className
      )}
    >
      {children}
    </section>
  )
}

export function PanelShell({ children, role, nav }: PanelShellProps) {
  const { user, logout, isLoading } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const [code, setCode] = useState<string | null>(null)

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

  return (
    <div className="flex min-h-screen bg-cream text-ink">
      <aside className="flex w-[220px] shrink-0 flex-col gap-6 bg-ink px-3.5 py-5 text-cream lg:w-56">
        <Link
          href={role === "ADMIN" ? "/admin" : "/gerente"}
          className="flex items-center gap-2.5 px-2"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-brand font-display text-lg font-black text-white">
            R
          </span>
          <span className="font-display text-lg font-extrabold tracking-tight">Resolveaí</span>
        </Link>

        <nav className="flex flex-1 flex-col gap-0.5">
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-cream/40">
            {role === "ADMIN" ? "Admin" : "Gerente"}
          </p>
          {nav.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/gerente" &&
                item.href !== "/admin" &&
                pathname.startsWith(item.href))
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center justify-between rounded-lg px-3 py-2.5 text-sm transition",
                  active
                    ? "bg-cream/10 font-semibold text-cream"
                    : "text-cream/65 hover:bg-cream/5 hover:text-cream"
                )}
              >
                <span>{item.label}</span>
                {item.badge && item.badge > 0 ? (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#E11D48] px-1.5 text-[10px] font-bold text-white">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            )
          })}
        </nav>

        {role === "GERENTE" && (
          <div className="rounded-xl bg-cream/10 p-3.5">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-brand">
              Seu código
            </p>
            <p className="font-display text-xl font-black tracking-[0.16em]">{code || "…"}</p>
            <button
              type="button"
              className="mt-2 block text-left text-xs text-cream/65 hover:text-cream"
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

        <button
          type="button"
          onClick={async () => {
            await logout()
            router.replace("/login")
          }}
          className="flex items-center gap-2 px-3 py-2 text-sm text-cream/65 hover:text-cream"
        >
          <LogOut className="h-4 w-4" />
          Sair
        </button>
      </aside>

      <div
        className="min-w-0 flex-1 overflow-auto p-6 lg:p-8"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgba(22,19,15,0.06) 1px, transparent 0)",
          backgroundSize: "18px 18px",
          backgroundColor: "#F2EEE7",
        }}
      >
        {children}
      </div>
    </div>
  )
}
