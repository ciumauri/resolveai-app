import Link from "next/link"
import { cn } from "@/lib/utils"

/** Shell split C7–C9 — tela inteira (hi-fi) */
export function AuthPanelShell({
  children,
  title,
  subtitle,
  stats,
  className,
}: {
  children: React.ReactNode
  title: React.ReactNode
  subtitle?: React.ReactNode
  stats?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("flex min-h-dvh w-full bg-cream", className)}>
      <aside className="relative hidden w-[min(42vw,520px)] shrink-0 flex-col bg-ink p-11 text-cream lg:flex">
        <Link href="/" className="mb-auto inline-flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-brand font-display text-xl font-black text-white">
            R
          </span>
          <span className="font-display text-xl font-extrabold tracking-tight">Resolveaí</span>
        </Link>

        <div className="mt-auto pt-16">
          <h1 className="font-display text-[44px] font-black leading-[0.98] tracking-[-0.035em]">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-4 max-w-[340px] text-base leading-relaxed text-cream/65">{subtitle}</p>
          ) : null}
          {stats ? (
            <div className="mt-10 flex gap-8 border-t border-cream/20 pt-6">{stats}</div>
          ) : null}
        </div>
      </aside>

      <div className="flex min-h-dvh flex-1 items-center justify-center bg-cream px-6 py-12 sm:px-10 lg:px-12">
        <div className="w-full max-w-[400px]">{children}</div>
      </div>
    </div>
  )
}

export function AuthFieldLabel({
  children,
  htmlFor,
  action,
}: {
  children: React.ReactNode
  htmlFor?: string
  action?: React.ReactNode
}) {
  return (
    <div className="mb-2 flex items-baseline justify-between gap-3">
      <label
        htmlFor={htmlFor}
        className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8A827A]"
      >
        {children}
      </label>
      {action}
    </div>
  )
}

export function AuthInput({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "w-full rounded-[13px] border border-ink bg-white px-4 py-4 text-base text-ink outline-none transition placeholder:text-[#8A827A] focus:border-ink focus:ring-2 focus:ring-ink/10 disabled:opacity-60",
        className
      )}
      {...props}
    />
  )
}

export function passwordStrength(password: string) {
  const len8 = password.length >= 8
  const upperNum = /[A-Z]/.test(password) && /\d/.test(password)
  const symbol = /[^A-Za-z0-9]/.test(password)
  const score = [len8, upperNum, symbol, password.length >= 12].filter(Boolean).length
  return { len8, upperNum, symbol, score }
}

export function firstNameFrom(emailOrName?: string | null) {
  if (!emailOrName) return "você"
  const raw = emailOrName.includes("@")
    ? emailOrName.split("@")[0]
    : emailOrName.split(/\s+/)[0]
  if (!raw) return "você"
  return raw.charAt(0).toUpperCase() + raw.slice(1)
}
