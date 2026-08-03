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
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

const URGENCY_FILTERS = [
  { value: "", label: "Todas" },
  { value: "TODAY", label: "Hoje" },
  { value: "THIS_WEEK", label: "Semana" },
  { value: "FLEX", label: "Flex" },
]

function urgencyLabel(u?: string) {
  if (u === "TODAY") return "Hoje"
  if (u === "THIS_WEEK") return "Esta semana"
  return "Flexível"
}

export default function DemandasPage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const [items, setItems] = useState<ServiceRequest[]>([])
  const [urgency, setUrgency] = useState("")
  const [bairro, setBairro] = useState("")

  useEffect(() => {
    if (!isLoading && !user) router.push("/login")
    if (!isLoading && user && user.role !== "PRESTADOR" && user.role !== "ADMIN") {
      router.push("/")
    }
  }, [isLoading, user, router])

  const load = () => {
    if (!user) return
    listOpenRequests({
      urgency: urgency || undefined,
      bairro: bairro.trim() || undefined,
    })
      .then(setItems)
      .catch((e) => toast.error("Erro", { description: e.message }))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, urgency])

  return (
    <PageShell>
      <PageHero title="Demandas" description="Feed ordenado por urgência — matching híbrido." />
      <div className={cn("mx-auto space-y-4 py-8", PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS)}>
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-wrap gap-2">
            {URGENCY_FILTERS.map((f) => (
              <button
                key={f.value || "all"}
                type="button"
                onClick={() => setUrgency(f.value)}
                className={cn(
                  "rounded-md border px-3 py-1.5 text-sm",
                  urgency === f.value
                    ? "border-brand bg-brand text-brand-foreground"
                    : "border-ink/25"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              placeholder="Bairro / Centro"
              value={bairro}
              onChange={(e) => setBairro(e.target.value)}
              className="max-w-[12rem]"
            />
            <Button type="button" variant="outline" className="border-ink" onClick={load}>
              Filtrar
            </Button>
          </div>
        </div>

        {items.map((r) => (
          <Link
            key={r.id}
            href={`/solicitacao/${r.id}`}
            className="resolve-card block p-4 transition hover:bg-sand/40"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-display font-semibold">
                {r.title || r.category_name} · {r.city_name}
              </p>
              <span className="rounded bg-ink px-2 py-0.5 text-xs text-cream">
                {urgencyLabel(r.urgency)}
              </span>
            </div>
            {r.neighborhood && (
              <p className="mt-1 text-xs text-forest">{r.neighborhood}</p>
            )}
            <p className="mt-2 text-sm text-muted-foreground line-clamp-2">{r.description}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              {r.quotes_count ?? 0} orçamento(s)
            </p>
          </Link>
        ))}
        {items.length === 0 && (
          <p className="text-sm text-muted-foreground">Nenhuma demanda aberta no momento.</p>
        )}
      </div>
    </PageShell>
  )
}
