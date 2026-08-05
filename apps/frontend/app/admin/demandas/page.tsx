"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

/** Alias legado: no hi-fi só existe Chamados (não Demandas). */
export default function AdminDemandasRedirectPage() {
  const router = useRouter()
  useEffect(() => {
    router.replace("/admin/chamados")
  }, [router])
  return (
    <div className="flex min-h-[40vh] items-center justify-center text-sm text-[#8A827A]">
      Redirecionando para Chamados…
    </div>
  )
}
