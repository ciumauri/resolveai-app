"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/contexts/auth-context"
import { PageHero } from "@/components/page-hero"
import { PageShell } from "@/components/page-shell"
import { PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS } from "@/lib/page-layout"
import { listOpenRequests, type ServiceRequest } from "@/lib/api/services"
import { toast } from "@/lib/utils/toast"
import { cn } from "@/lib/utils"

export default function DemandasPage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const [items, setItems] = useState<ServiceRequest[]>([])

  useEffect(() => {
    if (!isLoading && !user) router.push("/login")
    if (!isLoading && user && user.role !== "PRESTADOR" && user.role !== "ADMIN") {
      router.push("/")
    }
  }, [isLoading, user, router])

  useEffect(() => {
    if (!user) return
    listOpenRequests()
      .then(setItems)
      .catch((e) => toast.error("Erro", { description: e.message }))
  }, [user])

  return (
    <PageShell>
      <PageHero title="Demandas abertas" description="Orçamentos na sua cidade." />
      <div className={cn("mx-auto space-y-4 py-8", PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS)}>
        {items.map((r) => (
          <Link
            key={r.id}
            href={`/solicitacao/${r.id}`}
            className="block rounded-lg border border-border p-4 hover:bg-muted/40"
          >
            <p className="font-medium">
              {r.category_name} · {r.city_name}
            </p>
            <p className="text-sm text-muted-foreground line-clamp-2">{r.description}</p>
          </Link>
        ))}
        {items.length === 0 && (
          <p className="text-sm text-muted-foreground">Nenhuma demanda aberta no momento.</p>
        )}
      </div>
    </PageShell>
  )
}
