"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

export default function IndicacaoRedirect() {
  const router = useRouter()
  useEffect(() => {
    router.replace("/gerente")
  }, [router])
  return null
}
