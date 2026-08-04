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
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-cream">
      <header className="flex items-center justify-between px-6 py-4 lg:px-10">
        <SiteLogo href="/" size="header" />
        <Button asChild className="bg-brand hover:bg-brand-hover">
          <Link href="/login">Entrar</Link>
        </Button>
      </header>
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-brand/20 via-cream to-forest/10"
        aria-hidden
      />
      <section className="mx-auto flex max-w-3xl flex-1 flex-col justify-center gap-6 px-6 py-16 lg:px-10">
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-forest">Painel Resolveaí</p>
        <h1 className="font-display text-5xl font-extrabold tracking-tight text-ink sm:text-6xl">
          Gerentes e operação
        </h1>
        <p className="max-w-xl text-lg text-muted-foreground">
          Área interna para gerentes (indicação e comissões) e administradores (financeiro, catálogo e
          gateways). Contratantes e prestadores usam o app mobile.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg" className="bg-brand text-brand-foreground hover:bg-brand-hover">
            <Link href="/login">Entrar no painel</Link>
          </Button>
        </div>
      </section>
    </div>
  )
}
