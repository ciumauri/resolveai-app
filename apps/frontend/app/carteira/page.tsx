"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/contexts/auth-context"

export default function CarteiraRedirect() {
  const router = useRouter()
  const { user, isLoading } = useAuth()

  useEffect(() => {
    if (isLoading) return
    if (user?.role === "GERENTE" || user?.role === "ADMIN") {
      router.replace("/gerente/carteira")
    } else {
      router.replace("/login")
    }
  }, [user, isLoading, router])

  return null
}
