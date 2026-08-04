"use client"

import { useEffect, useState } from "react"
import { PanelSurface, PanelTopBar, StatusPill } from "@/components/panel-shell"
import {
  adminGetMercadoPago,
  adminGetPaymentRouting,
  adminGetStripe,
  adminListWebhooks,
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
  const [webhooks, setWebhooks] = useState<
    Awaited<ReturnType<typeof adminListWebhooks>>["items"]
  >([])
  const [webhookTotal, setWebhookTotal] = useState(0)

  useEffect(() => {
    Promise.all([
      adminGetStripe(),
      adminGetMercadoPago(),
      adminGetPaymentRouting(),
      adminListWebhooks({ limit: 40 }).catch(() => ({ items: [], total: 0 })),
    ])
      .then(([s, m, r, wh]) => {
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
        setWebhooks(wh.items)
        setWebhookTotal(wh.total)
      })
      .catch((e) => toast.error("Erro", { description: e.message }))
  }, [])

  return (
    <>
      <PanelTopBar
        title="Gateways"
        subtitle="Credenciais e roteamento de PIX / cartão"
        actions={
          <>
            <StatusPill label={meta.mpToken ? "MP · online" : "MP · off"} tone={meta.mpToken ? "ok" : "off"} />
            <StatusPill
              label={meta.stripeSecret ? "Stripe · online" : "Stripe · off"}
              tone={meta.stripeSecret ? "ok" : "off"}
            />
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <PanelSurface className="space-y-4 p-5">
          <h2 className="font-display text-lg font-extrabold">Roteamento</h2>
          <div className="grid gap-2 text-sm">
            <div className="flex items-center justify-between rounded-lg border border-[#E0D9CD] bg-white px-3 py-2">
              <span>PIX → {pixProvider === "none" ? "nenhum" : pixProvider}</span>
              <StatusPill
                label={pixProvider === "none" ? "Standby" : "Ativo"}
                tone={pixProvider === "none" ? "off" : "ok"}
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-[#E0D9CD] bg-white px-3 py-2">
              <span>Cartão → {cardProvider === "none" ? "nenhum" : cardProvider}</span>
              <StatusPill
                label={cardProvider === "none" ? "Standby" : "Ativo"}
                tone={cardProvider === "none" ? "off" : "ok"}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>PIX</Label>
            <select
              className="flex h-10 w-full rounded-md border border-[#D4CDC2] bg-white px-3 text-sm"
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
              className="flex h-10 w-full rounded-md border border-[#D4CDC2] bg-white px-3 text-sm"
              value={cardProvider}
              onChange={(e) => setCardProvider(e.target.value)}
            >
              <option value="stripe">Stripe</option>
              <option value="mercado_pago">Mercado Pago</option>
              <option value="none">Nenhum</option>
            </select>
          </div>
          <Button
            className="bg-brand hover:bg-brand-hover"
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
        </PanelSurface>

        <PanelSurface className="space-y-3 p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-extrabold">Webhooks</h2>
              <p className="text-xs text-[#8A827A]">
                Últimos eventos em <code className="text-[11px]">/api/webhooks/*</code>
                {webhookTotal > 0 ? ` · ${webhookTotal} no total` : ""}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="border-[#D4CDC2] bg-white"
              onClick={() =>
                adminListWebhooks({ limit: 40 })
                  .then((r) => {
                    setWebhooks(r.items)
                    setWebhookTotal(r.total)
                  })
                  .catch((e) => toast.error("Erro", { description: e.message }))
              }
            >
              Atualizar
            </Button>
          </div>
          <ul className="mb-3 space-y-2 text-sm">
            <li className="flex items-center justify-between rounded-lg border border-dashed border-[#D4CDC2] px-3 py-2">
              <span>Mercado Pago</span>
              <StatusPill
                label={meta.mpToken ? "Credenciais ok" : "Sem token"}
                tone={meta.mpToken ? "ok" : "warn"}
              />
            </li>
            <li className="flex items-center justify-between rounded-lg border border-dashed border-[#D4CDC2] px-3 py-2">
              <span>Stripe</span>
              <StatusPill
                label={meta.stripeSecret ? "Credenciais ok" : "Sem secret"}
                tone={meta.stripeSecret ? "ok" : "warn"}
              />
            </li>
          </ul>
          {webhooks.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[#D4CDC2] px-3 py-6 text-center text-sm text-[#8A827A]">
              Nenhum webhook registrado ainda. Quando o PSP notificar, os eventos aparecem aqui.
            </p>
          ) : (
            <div className="max-h-72 overflow-auto rounded-lg border border-[#E0D9CD]">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-[#F7F3EC] text-[10px] font-bold uppercase tracking-wide text-[#8A827A]">
                  <tr>
                    <th className="px-3 py-2">Quando</th>
                    <th className="px-3 py-2">PSP</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Detalhe</th>
                  </tr>
                </thead>
                <tbody>
                  {webhooks.map((w) => (
                    <tr key={w.id} className="border-t border-[#E0D9CD] bg-white">
                      <td className="whitespace-nowrap px-3 py-2 text-[#8A827A]">
                        {w.created_at
                          ? new Date(w.created_at).toLocaleString("pt-BR")
                          : "—"}
                      </td>
                      <td className="px-3 py-2 font-medium">{w.provider}</td>
                      <td className="px-3 py-2">
                        <StatusPill
                          label={w.status}
                          tone={
                            w.status === "processed"
                              ? "ok"
                              : w.status === "error"
                                ? "warn"
                                : "off"
                          }
                        />
                      </td>
                      <td className="max-w-[280px] truncate px-3 py-2 text-[#8A827A]" title={w.detail || ""}>
                        {w.topic ? `${w.topic} · ` : ""}
                        {w.detail || w.external_id || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </PanelSurface>

        <PanelSurface className="space-y-4 p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-extrabold">Stripe</h2>
            <StatusPill
              label={meta.stripeSecret ? "online" : "off"}
              tone={meta.stripeSecret ? "ok" : "off"}
            />
          </div>
          <div className="space-y-2">
            <Label>Modo</Label>
            <select
              className="flex h-10 w-full rounded-md border border-[#D4CDC2] bg-white px-3 text-sm"
              value={stripeMode}
              onChange={(e) => setStripeMode(e.target.value)}
            >
              <option value="test">test</option>
              <option value="live">live</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label>Publishable key</Label>
            <Input
              value={stripePub}
              onChange={(e) => setStripePub(e.target.value)}
              className="border-[#D4CDC2] bg-white"
            />
          </div>
          <div className="space-y-2">
            <Label>Secret (deixe vazio para manter)</Label>
            <Input
              type="password"
              value={stripeSecret}
              onChange={(e) => setStripeSecret(e.target.value)}
              placeholder="sk_…"
              className="border-[#D4CDC2] bg-white"
            />
          </div>
          <Button
            variant="outline"
            className="border-ink bg-white"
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
        </PanelSurface>

        <PanelSurface className="space-y-4 p-5 lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-extrabold">Mercado Pago</h2>
            <StatusPill
              label={meta.mpToken ? "online" : "off"}
              tone={meta.mpToken ? "ok" : "off"}
            />
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <div className="space-y-2">
              <Label>Modo</Label>
              <select
                className="flex h-10 w-full rounded-md border border-[#D4CDC2] bg-white px-3 text-sm"
                value={mpMode}
                onChange={(e) => setMpMode(e.target.value)}
              >
                <option value="test">test</option>
                <option value="production">production</option>
              </select>
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>Public key</Label>
              <Input
                value={mpPub}
                onChange={(e) => setMpPub(e.target.value)}
                className="border-[#D4CDC2] bg-white"
              />
            </div>
            <div className="space-y-2 md:col-span-3">
              <Label>Access token (deixe vazio para manter)</Label>
              <Input
                type="password"
                value={mpToken}
                onChange={(e) => setMpToken(e.target.value)}
                placeholder="APP_USR-…"
                className="border-[#D4CDC2] bg-white"
              />
            </div>
          </div>
          <Button
            variant="outline"
            className="border-ink bg-white"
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
        </PanelSurface>
      </div>
    </>
  )
}
