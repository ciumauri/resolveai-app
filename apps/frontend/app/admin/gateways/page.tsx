"use client"

import { useEffect, useState } from "react"
import { PanelTopBar } from "@/components/panel-shell"
import {
  adminGetMercadoPago,
  adminGetPaymentRouting,
  adminGetStripe,
  adminPutMercadoPago,
  adminPutPaymentRouting,
  adminPutStripe,
} from "@/lib/api/services"
import { toast } from "@/lib/utils/toast"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default function AdminGatewaysPage() {
  const [stripeMode, setStripeMode] = useState("test")
  const [stripePub, setStripePub] = useState("")
  const [stripeSecret, setStripeSecret] = useState("")
  const [mpMode, setMpMode] = useState("test")
  const [mpPub, setMpPub] = useState("")
  const [mpToken, setMpToken] = useState("")
  const [pixProvider, setPixProvider] = useState("mercado_pago")
  const [cardProvider, setCardProvider] = useState("stripe")
  const [meta, setMeta] = useState({ stripeSecret: false, mpToken: false })

  useEffect(() => {
    Promise.all([adminGetStripe(), adminGetMercadoPago(), adminGetPaymentRouting()])
      .then(([s, m, r]) => {
        setStripeMode(s.stripe_mode || "test")
        setStripePub(
          (s.stripe_mode === "live"
            ? s.stripe_live_publishable_key
            : s.stripe_test_publishable_key) || ""
        )
        setMeta((prev) => ({
          ...prev,
          stripeSecret: s.stripe_mode === "live" ? s.live_secret_configured : s.test_secret_configured,
        }))
        setMpMode(m.mp_mode || "test")
        setMpPub(
          (m.mp_mode === "production" ? m.production_public_key : m.test_public_key) || ""
        )
        setMeta((prev) => ({
          ...prev,
          mpToken:
            m.mp_mode === "production"
              ? m.production_access_token_configured
              : m.test_access_token_configured,
        }))
        setPixProvider(r.pix_provider)
        setCardProvider(r.card_provider)
      })
      .catch((e) => toast.error("Erro", { description: e.message }))
  }, [])

  return (
    <>
      <PanelTopBar title="Gateways" subtitle="Stripe · Mercado Pago · roteamento" />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="resolve-card !rounded-[14px] space-y-3 p-5">
          <h2 className="font-display text-lg font-extrabold">Roteamento</h2>
          <div className="space-y-2">
            <Label>PIX</Label>
            <select
              className="flex h-10 w-full rounded-md border border-ink/20 bg-background px-3 text-sm"
              value={pixProvider}
              onChange={(e) => setPixProvider(e.target.value)}
            >
              <option value="mercado_pago">Mercado Pago</option>
              <option value="stripe">Stripe</option>
              <option value="none">Nenhum</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label>Cartão</Label>
            <select
              className="flex h-10 w-full rounded-md border border-ink/20 bg-background px-3 text-sm"
              value={cardProvider}
              onChange={(e) => setCardProvider(e.target.value)}
            >
              <option value="stripe">Stripe</option>
              <option value="mercado_pago">Mercado Pago</option>
              <option value="none">Nenhum</option>
            </select>
          </div>
          <Button
            className="bg-brand"
            onClick={async () => {
              try {
                await adminPutPaymentRouting({
                  pix_provider: pixProvider,
                  card_provider: cardProvider,
                })
                toast.success("Roteamento salvo")
              } catch (e) {
                toast.error("Erro", { description: e instanceof Error ? e.message : "Falha" })
              }
            }}
          >
            Salvar roteamento
          </Button>
        </section>

        <section className="resolve-card !rounded-[14px] space-y-3 p-5">
          <h2 className="font-display text-lg font-extrabold">Stripe</h2>
          <p className="text-xs text-[#8A827A]">
            Segredo configurado: {meta.stripeSecret ? "sim" : "não"}
          </p>
          <div className="space-y-2">
            <Label>Modo</Label>
            <select
              className="flex h-10 w-full rounded-md border border-ink/20 bg-background px-3 text-sm"
              value={stripeMode}
              onChange={(e) => setStripeMode(e.target.value)}
            >
              <option value="test">test</option>
              <option value="live">live</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label>Publishable key</Label>
            <Input value={stripePub} onChange={(e) => setStripePub(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Secret (deixe vazio para manter)</Label>
            <Input
              type="password"
              value={stripeSecret}
              onChange={(e) => setStripeSecret(e.target.value)}
              placeholder="sk_…"
            />
          </div>
          <Button
            variant="outline"
            className="border-ink"
            onClick={async () => {
              try {
                const body: Record<string, unknown> = { stripe_mode: stripeMode }
                if (stripeMode === "live") {
                  body.stripe_live_publishable_key = stripePub
                  if (stripeSecret) body.stripe_live_secret = stripeSecret
                } else {
                  body.stripe_test_publishable_key = stripePub
                  if (stripeSecret) body.stripe_test_secret = stripeSecret
                }
                await adminPutStripe(body)
                toast.success("Stripe salvo")
                setStripeSecret("")
              } catch (e) {
                toast.error("Erro", { description: e instanceof Error ? e.message : "Falha" })
              }
            }}
          >
            Salvar Stripe
          </Button>
        </section>

        <section className="resolve-card !rounded-[14px] space-y-3 p-5 lg:col-span-2">
          <h2 className="font-display text-lg font-extrabold">Mercado Pago</h2>
          <p className="text-xs text-[#8A827A]">
            Access token configurado: {meta.mpToken ? "sim" : "não"}
          </p>
          <div className="grid gap-3 md:grid-cols-3">
            <div className="space-y-2">
              <Label>Modo</Label>
              <select
                className="flex h-10 w-full rounded-md border border-ink/20 bg-background px-3 text-sm"
                value={mpMode}
                onChange={(e) => setMpMode(e.target.value)}
              >
                <option value="test">test</option>
                <option value="production">production</option>
              </select>
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>Public key</Label>
              <Input value={mpPub} onChange={(e) => setMpPub(e.target.value)} />
            </div>
            <div className="space-y-2 md:col-span-3">
              <Label>Access token (deixe vazio para manter)</Label>
              <Input
                type="password"
                value={mpToken}
                onChange={(e) => setMpToken(e.target.value)}
                placeholder="APP_USR-…"
              />
            </div>
          </div>
          <Button
            variant="outline"
            className="border-ink"
            onClick={async () => {
              try {
                const body: Record<string, unknown> = { mp_mode: mpMode }
                if (mpMode === "production") {
                  body.production_public_key = mpPub
                  if (mpToken) body.production_access_token = mpToken
                } else {
                  body.test_public_key = mpPub
                  if (mpToken) body.test_access_token = mpToken
                }
                await adminPutMercadoPago(body)
                toast.success("Mercado Pago salvo")
                setMpToken("")
              } catch (e) {
                toast.error("Erro", { description: e instanceof Error ? e.message : "Falha" })
              }
            }}
          >
            Salvar Mercado Pago
          </Button>
        </section>
      </div>
    </>
  )
}
