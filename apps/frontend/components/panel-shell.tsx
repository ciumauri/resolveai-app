"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useState, type ReactNode } from "react"
import { useAuth } from "@/lib/contexts/auth-context"
import { getMyReferralCode } from "@/lib/api/services"
import { cn } from "@/lib/utils"
import { LogOut } from "lucide-react"

type NavItem = { href: string; label: string }

type PanelShellProps = {
  children: ReactNode
  role: "GERENTE" | "ADMIN"
  nav: NavItem[]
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
  const { user } = useAuth()
  const initials = (user?.email || "??").slice(0, 2).toUpperCase()

  return (
    <header className="-mx-6 -mt-6 mb-6 flex items-center justify-between gap-4 border-b border-[#E0D9CD] bg-white px-6 py-5 lg:-mx-8 lg:-mt-8 lg:mb-8 lg:px-8">
      <div className="min-w-0">
        {subtitle && (
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8A827A]">
            {subtitle}
          </p>
        )}
        <h1 className="font-display truncate text-2xl font-black tracking-tight lg:text-[26px]">
          {title}
        </h1>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        {actions}
        <div className="flex h-10 w-10 items-center justify-center rounded-[11px] border border-[#E0D9CD] bg-cream text-xs font-bold">
          {initials}
        </div>
      </div>
    </header>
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
    if (role === "GERENTE" && user.role !== "GERENTE" && user.role !== "ADMIN") {
      router.replace("/login")
      return
    }
    if (role === "ADMIN" && user.role !== "ADMIN") {
      router.replace("/login")
    }
  }, [user, isLoading, role, router])

  useEffect(() => {
    if (role !== "GERENTE" || !user) return
    if (user.role !== "GERENTE" && user.role !== "ADMIN") return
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
      <aside className="flex w-56 shrink-0 flex-col gap-6 bg-ink px-4 py-5 text-cream lg:w-60">
        <Link href={role === "ADMIN" ? "/admin" : "/gerente"} className="flex items-center gap-2.5 px-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand font-display text-lg font-black text-white">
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
                  "rounded-lg px-3 py-2.5 text-sm transition",
                  active
                    ? "bg-cream/10 font-semibold text-cream"
                    : "text-cream/65 hover:bg-cream/5 hover:text-cream"
                )}
              >
                {item.label}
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
            <Link
              href="/gerente/convidar"
              className="mt-2 block text-xs text-cream/65 hover:text-cream"
            >
              Copiar link ↗
            </Link>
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

      <div className="min-w-0 flex-1 overflow-auto p-6 lg:p-8">{children}</div>
    </div>
  )
}
