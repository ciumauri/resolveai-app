"use client"

import { useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/contexts/auth-context"
import { panelHomeForRole } from "@/lib/panel-routes"
import { Button } from "@/components/ui/button"
import { SiteLogo } from "@/components/site-logo"
import { LandingPage } from "@/components/landing/landing-page"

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
          Sua conta ({user.role}) usa o app mobile. Este site é a vitrine e o painel de gerente/admin.
        </p>
        <Button asChild variant="outline" className="border-ink">
          <Link href="/login">Trocar conta</Link>
        </Button>
      </div>
    )
  }

  if (isLoading || (user && panelHomeForRole(user.role))) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={{ background: "#DBE6D2" }}>
        <p className="font-display text-sm font-semibold tracking-wide text-[#146B3F]">Resolveaí</p>
      </div>
    )
  }

  return <LandingPage />
}
