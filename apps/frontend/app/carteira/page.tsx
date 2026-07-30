"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/contexts/auth-context"
import { PageHero } from "@/components/page-hero"
import { PageShell } from "@/components/page-shell"
import { PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS } from "@/lib/page-layout"
import { getMyWallet } from "@/lib/api/services"
import { toast } from "@/lib/utils/toast"
import { cn } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function CarteiraPage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const [available, setAvailable] = useState("0")
  const [pending, setPending] = useState("0")

  useEffect(() => {
    if (!isLoading && !user) router.push("/login")
  }, [isLoading, user, router])

  useEffect(() => {
    if (!user) return
    getMyWallet()
      .then((w) => {
        setAvailable(Number(w.balance_available).toFixed(2))
        setPending(Number(w.balance_pending).toFixed(2))
      })
      .catch((e) => toast.error("Erro", { description: e.message }))
  }, [user])

  return (
    <PageShell>
      <PageHero title="Carteira" description="Saldos de serviços e comissões de indicação." />
      <div className={cn("mx-auto py-8", PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS)}>
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Saldo</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-2xl font-semibold">R$ {available}</p>
            <p className="text-sm text-muted-foreground">Pendente: R$ {pending}</p>
            <p className="text-xs text-muted-foreground">Saques PIX na próxima iteração do painel.</p>
          </CardContent>
        </Card>
      </div>
    </PageShell>
  )
}
