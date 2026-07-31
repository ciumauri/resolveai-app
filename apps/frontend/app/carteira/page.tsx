"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/contexts/auth-context"
import { PageHero } from "@/components/page-hero"
import { PageShell } from "@/components/page-shell"
import { PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS } from "@/lib/page-layout"
import { createWithdrawal, getMyWallet, listMyWithdrawals } from "@/lib/api/services"
import { updatePayoutProfile } from "@/lib/api/auth"
import { toast } from "@/lib/utils/toast"
import { cn } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default function CarteiraPage() {
  const { user, isLoading, refreshUser } = useAuth()
  const router = useRouter()
  const [available, setAvailable] = useState("0")
  const [pending, setPending] = useState("0")
  const [amount, setAmount] = useState("")
  const [pixKey, setPixKey] = useState("")
  const [withdrawals, setWithdrawals] = useState<
    Array<{ id: string; amount_brl: string; status: string; created_at?: string | null }>
  >([])

  const load = async () => {
    const [w, list] = await Promise.all([getMyWallet(), listMyWithdrawals()])
    setAvailable(Number(w.balance_available).toFixed(2))
    setPending(Number(w.balance_pending).toFixed(2))
    setWithdrawals(list.items)
  }

  useEffect(() => {
    if (!isLoading && !user) router.push("/login")
  }, [isLoading, user, router])

  useEffect(() => {
    if (!user) return
    setPixKey(user.payout_pix_key || "")
    load().catch((e) => toast.error("Erro", { description: e.message }))
  }, [user])

  const onSavePix = async () => {
    try {
      await updatePayoutProfile({ payout_pix_key: pixKey, payout_pix_key_type: "random" })
      await refreshUser()
      toast.success("Chave PIX salva")
    } catch (e) {
      toast.error("Erro", { description: e instanceof Error ? e.message : "Falha" })
    }
  }

  const onWithdraw = async () => {
    try {
      await createWithdrawal(Number(amount))
      toast.success("Saque solicitado")
      setAmount("")
      await load()
    } catch (e) {
      toast.error("Erro", { description: e instanceof Error ? e.message : "Falha" })
    }
  }

  return (
    <PageShell>
      <PageHero title="Carteira" description="Saldos, PIX e pedidos de saque." />
      <div className={cn("mx-auto grid gap-6 py-8 md:grid-cols-2", PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS)}>
        <Card>
          <CardHeader>
            <CardTitle>Saldo</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-2xl font-semibold">R$ {available}</p>
            <p className="text-sm text-muted-foreground">Pendente em saque: R$ {pending}</p>
            <div className="space-y-2 pt-4">
              <Label>Valor do saque</Label>
              <Input type="number" step="0.01" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} />
              <Button onClick={onWithdraw} disabled={!amount}>
                Solicitar saque PIX
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Chave PIX</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input value={pixKey} onChange={(e) => setPixKey(e.target.value)} placeholder="sua-chave-pix" />
            <Button variant="outline" onClick={onSavePix}>
              Salvar PIX
            </Button>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Histórico de saques</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {withdrawals.map((w) => (
              <div key={w.id} className="flex justify-between border-b border-border py-2 last:border-0">
                <span>R$ {Number(w.amount_brl).toFixed(2)}</span>
                <span className="text-muted-foreground">{w.status}</span>
              </div>
            ))}
            {withdrawals.length === 0 && <p className="text-muted-foreground">Nenhum saque ainda.</p>}
          </CardContent>
        </Card>
      </div>
    </PageShell>
  )
}
