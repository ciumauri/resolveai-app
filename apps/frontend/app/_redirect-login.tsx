"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

/** Rotas A/B web → login (fluxos no app mobile). */
export default function RedirectToLogin() {
  const router = useRouter()
  useEffect(() => {
    router.replace("/login")
  }, [router])
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream text-muted-foreground">
      Redirecionando…
    </div>
  )
}
