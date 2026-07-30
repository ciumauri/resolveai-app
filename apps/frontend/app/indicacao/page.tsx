"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/contexts/auth-context"
import { PageHero } from "@/components/page-hero"
import { PageShell } from "@/components/page-shell"
import { PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS } from "@/lib/page-layout"
import { getMyReferralCode } from "@/lib/api/services"
import { toast } from "@/lib/utils/toast"
import { cn } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

export default function IndicacaoPage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const [code, setCode] = useState("")

  useEffect(() => {
    if (!isLoading && !user) router.push("/login")
    if (!isLoading && user && user.role !== "GERENTE" && user.role !== "ADMIN") {
      router.push("/")
    }
  }, [isLoading, user, router])

  useEffect(() => {
    if (!user) return
    getMyReferralCode()
      .then((r) => setCode(r.code))
      .catch((e) => toast.error("Erro", { description: e.message }))
  }, [user])

  return (
    <PageShell>
      <PageHero
        title="Indicação"
        description="Compartilhe o código. Você recebe 10% de cada serviço pago dos prestadores indicados."
      />
      <div className={cn("mx-auto py-8", PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS)}>
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Seu código</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-3xl font-mono tracking-widest">{code || "…"}</p>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (code) {
                  void navigator.clipboard.writeText(code)
                  toast.success("Código copiado")
                }
              }}
            >
              Copiar
            </Button>
          </CardContent>
        </Card>
      </div>
    </PageShell>
  )
}
