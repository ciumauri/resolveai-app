"use client"

import { useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/contexts/auth-context"
import { panelHomeForRole } from "@/lib/panel-routes"
import { Button } from "@/components/ui/button"
import { SiteLogo } from "@/components/site-logo"

export default function HomePage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (isLoading || !user) return
    const dest = panelHomeForRole(user.role)
    if (dest) router.replace(dest)
  }, [user, isLoading, router])

  if (!isLoading && user && !panelHomeForRole(user.role)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-cream px-6 text-center">
        <SiteLogo size="default" />
        <p className="max-w-md text-muted-foreground">
          Sua conta ({user.role}) usa o app mobile. Este site é só para gerente e admin.
        </p>
        <Button asChild variant="outline" className="border-ink">
          <Link href="/login">Trocar conta</Link>
        </Button>
      </div>
    )
  }

  return (
    <div
      className="relative flex min-h-screen flex-col overflow-hidden"
      style={{
        backgroundColor: "#F2EEE7",
        backgroundImage:
          "radial-gradient(circle at 1px 1px, rgba(22,19,15,0.07) 1px, transparent 0)",
        backgroundSize: "18px 18px",
      }}
    >
      <div
        className="pointer-events-none absolute -left-24 top-0 h-[420px] w-[420px] rounded-full bg-brand/15 blur-3xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute bottom-0 right-0 h-[380px] w-[380px] rounded-full bg-forest/10 blur-3xl"
        aria-hidden
      />

      <header className="relative z-10 flex items-center justify-between px-6 py-5 lg:px-10">
        <SiteLogo href="/" size="header" />
        <Button asChild className="rounded-full bg-brand px-5 hover:bg-brand-hover">
          <Link href="/login">Entrar</Link>
        </Button>
      </header>

      <section className="relative z-10 mx-auto flex max-w-3xl flex-1 flex-col justify-center gap-6 px-6 py-16 lg:px-10">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-forest">
          Painel Resolveaí
        </p>
        <h1 className="font-display text-5xl font-black tracking-tight text-ink sm:text-6xl">
          Gerentes e operação
        </h1>
        <p className="max-w-xl text-lg leading-relaxed text-[#5C564E]">
          Área interna para gerentes (indicação e comissões) e administradores (financeiro, catálogo
          e gateways). Contratantes e prestadores usam o app mobile.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Button
            asChild
            size="lg"
            className="rounded-full bg-brand px-7 text-brand-foreground hover:bg-brand-hover"
          >
            <Link href="/login">Entrar no painel</Link>
          </Button>
        </div>
      </section>
    </div>
  )
}
