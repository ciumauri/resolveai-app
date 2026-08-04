"use client"

import { useEffect, useState } from "react"
import { PanelTopBar } from "@/components/panel-shell"
import { createWithdrawal, getMyWallet, listMyWithdrawals } from "@/lib/api/services"
import { updatePayoutProfile } from "@/lib/api/auth"
import { useAuth } from "@/lib/contexts/auth-context"
import { toast } from "@/lib/utils/toast"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default function GerenteCarteiraPage() {
  const { user, refreshUser } = useAuth()
  const [available, setAvailable] = useState("0")
  const [pending, setPending] = useState("0")
  const [amount, setAmount] = useState("")
  const [pixKey, setPixKey] = useState("")
  const [withdrawals, setWithdrawals] = useState<
    Array<{ id: string; amount_brl: string; status: string }>
  >([])

  const load = async () => {
    const [w, list] = await Promise.all([getMyWallet(), listMyWithdrawals()])
    setAvailable(Number(w.balance_available).toFixed(2))
    setPending(Number(w.balance_pending).toFixed(2))
    setWithdrawals(list.items)
  }

  useEffect(() => {
    setPixKey(user?.payout_pix_key || "")
    load().catch((e) => toast.error("Erro", { description: e.message }))
  }, [user])

  return (
    <>
      <PanelTopBar title="Carteira" subtitle="Saldo e saques PIX" />

      <div className="grid gap-4 md:grid-cols-2">
        <section className="resolve-card !rounded-[14px] space-y-3 p-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8A827A]">Saldo</p>
          <p className="font-display text-3xl font-black">R$ {available}</p>
          <p className="text-sm text-[#8A827A]">Pendente em saque: R$ {pending}</p>
          <div className="space-y-2 pt-2">
            <Label>Valor do saque</Label>
            <Input
              type="number"
              step="0.01"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <Button
              className="bg-forest"
              disabled={!amount}
              onClick={async () => {
                try {
                  await createWithdrawal(Number(amount))
                  toast.success("Saque solicitado")
                  setAmount("")
                  await load()
                } catch (e) {
                  toast.error("Erro", { description: e instanceof Error ? e.message : "Falha" })
                }
              }}
            >
              Solicitar saque PIX
            </Button>
          </div>
        </section>

        <section className="resolve-card !rounded-[14px] space-y-3 p-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8A827A]">
            Chave PIX
          </p>
          <Input value={pixKey} onChange={(e) => setPixKey(e.target.value)} placeholder="sua-chave" />
          <Button
            variant="outline"
            className="border-ink"
            onClick={async () => {
              try {
                await updatePayoutProfile({ payout_pix_key: pixKey, payout_pix_key_type: "random" })
                await refreshUser()
                toast.success("Chave PIX salva")
              } catch (e) {
                toast.error("Erro", { description: e instanceof Error ? e.message : "Falha" })
              }
            }}
          >
            Salvar PIX
          </Button>
        </section>

        <section className="resolve-card !rounded-[14px] p-5 md:col-span-2">
          <h2 className="font-display mb-3 text-lg font-extrabold">Histórico de saques</h2>
          {withdrawals.map((w) => (
            <div
              key={w.id}
              className="flex justify-between border-b border-[#E0D9CD] py-2.5 text-sm last:border-0"
            >
              <span>R$ {Number(w.amount_brl).toFixed(2)}</span>
              <span className="text-[#8A827A]">{w.status}</span>
            </div>
          ))}
          {withdrawals.length === 0 && (
            <p className="text-sm text-[#8A827A]">Nenhum saque ainda.</p>
          )}
        </section>
      </div>
    </>
  )
}
