"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/contexts/auth-context"
import { PageHero } from "@/components/page-hero"
import { PageShell } from "@/components/page-shell"
import { PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS } from "@/lib/page-layout"
import { listMyRequests, type ServiceRequest } from "@/lib/api/services"
import { toast } from "@/lib/utils/toast"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

export default function MinhasSolicitacoesPage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const [items, setItems] = useState<ServiceRequest[]>([])

  useEffect(() => {
    if (!isLoading && !user) router.push("/login")
  }, [isLoading, user, router])

  useEffect(() => {
    if (!user) return
    listMyRequests()
      .then(setItems)
      .catch((e) => toast.error("Erro", { description: e.message }))
  }, [user])

  return (
    <PageShell>
      <PageHero title="Minhas solicitações" description="Acompanhe orçamentos e pagamentos." />
      <div className={cn("mx-auto space-y-4 py-8", PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS)}>
        <Button asChild>
          <Link href="/solicitar">Nova solicitação</Link>
        </Button>
        {items.map((r) => (
          <Link
            key={r.id}
            href={`/solicitacao/${r.id}`}
            className="resolve-card block p-4 hover:bg-sand/40"
          >
            <p className="font-display font-semibold">
              {r.title || r.category_name} · {r.city_name}
            </p>
            <p className="text-sm text-muted-foreground">
              {r.status} — {r.address_text}
            </p>
            {typeof r.notified_count === "number" && (
              <p className="mt-1 text-xs text-forest">
                {r.notified_count} notificados · {r.quotes_count ?? 0} orçamentos
              </p>
            )}
          </Link>
        ))}
        {items.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma solicitação.</p>}
      </div>
    </PageShell>
  )
}
