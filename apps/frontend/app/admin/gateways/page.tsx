"use client"

import { useEffect, useState } from "react"
import { PanelSurface, PanelTopBar, StatusPill } from "@/components/panel-shell"
import {
  adminGetLedgerSettings,
  adminGetMercadoPago,
  adminGetPaymentRouting,
  adminGetStripe,
  adminListWebhooks,
  adminPutLedgerSettings,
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
  const [platformFee, setPlatformFee] = useState("10")
  const [managerFee, setManagerFee] = useState("5")
  const [referrerFee, setReferrerFee] = useState("5")
  const [providerNet, setProviderNet] = useState("80")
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
      adminGetLedgerSettings(),
      adminListWebhooks({ limit: 40 }).catch(() => ({ items: [], total: 0 })),
    ])
      .then(([s, m, r, ledger, wh]) => {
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
        setPlatformFee(String(ledger.platform_fee_percent))
        setManagerFee(String(ledger.manager_fee_percent ?? 5))
        setReferrerFee(String(ledger.referrer_fee_percent ?? 5))
        setProviderNet(String(ledger.provider_net_percent))
        setWebhooks(wh.items)
        setWebhookTotal(wh.total)
      })
      .catch((e) => toast.error("Erro", { description: e.message }))
  }, [])

  return (
    <>
      <PanelTopBar
        title="Pagamentos"
        subtitle="Roteamento por método · constantes do ledger"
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
            <div className="flex items-center justify-between rounded-lg border border-[#D0DCC8] bg-white px-3 py-2">
              <span>PIX → {pixProvider === "none" ? "nenhum" : pixProvider}</span>
              <StatusPill
                label={pixProvider === "none" ? "Standby" : "Ativo"}
                tone={pixProvider === "none" ? "off" : "ok"}
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-[#D0DCC8] bg-white px-3 py-2">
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
              className="flex h-10 w-full rounded-md border border-[#C5D4BE] bg-white px-3 text-sm"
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
              className="flex h-10 w-full rounded-md border border-[#C5D4BE] bg-white px-3 text-sm"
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

        <PanelSurface className="space-y-4 bg-ink p-5 text-cream">
          <div>
            <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-brand">
              Constantes do ledger
            </p>
            <p className="text-xs text-cream/55">
              Alterar afeta só pedidos futuros. Cada pedido congela os valores no aceite.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label className="text-cream/70">Taxa da plataforma (%)</Label>
              <Input
                type="number"
                min={0}
                max={100}
                step="0.01"
                value={platformFee}
                onChange={(e) => {
                  setPlatformFee(e.target.value)
                  const p = Number(e.target.value) || 0
                  const m = Number(managerFee) || 0
                  const r = Number(referrerFee) || 0
                  setProviderNet(String(Math.max(0, +(100 - p - m - r).toFixed(2))))
                }}
                className="border-white/15 bg-white/10 text-cream placeholder:text-cream/40 focus-visible:ring-brand/40"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-cream/70">Comissão do gerente (%)</Label>
              <Input
                type="number"
                min={0}
                max={100}
                step="0.01"
                value={managerFee}
                onChange={(e) => {
                  setManagerFee(e.target.value)
                  const m = Number(e.target.value) || 0
                  const p = Number(platformFee) || 0
                  const r = Number(referrerFee) || 0
                  setProviderNet(String(Math.max(0, +(100 - p - m - r).toFixed(2))))
                }}
                className="border-white/15 bg-white/10 text-cream placeholder:text-cream/40 focus-visible:ring-brand/40"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-cream/70">Taxa do prestador indicador (%)</Label>
              <Input
                type="number"
                min={0}
                max={100}
                step="0.01"
                value={referrerFee}
                onChange={(e) => {
                  setReferrerFee(e.target.value)
                  const r = Number(e.target.value) || 0
                  const p = Number(platformFee) || 0
                  const m = Number(managerFee) || 0
                  setProviderNet(String(Math.max(0, +(100 - p - m - r).toFixed(2))))
                }}
                className="border-white/15 bg-white/10 text-cream placeholder:text-cream/40 focus-visible:ring-brand/40"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-cream/70">Líquido do prestador (%)</Label>
              <Input
                type="number"
                min={0}
                max={100}
                step="0.01"
                value={providerNet}
                onChange={(e) => {
                  setProviderNet(e.target.value)
                  const n = Number(e.target.value) || 0
                  const p = Number(platformFee) || 0
                  const r = Number(referrerFee) || 0
                  setManagerFee(String(Math.max(0, +(100 - p - r - n).toFixed(2))))
                }}
                className="border-white/15 bg-white/10 text-cream placeholder:text-cream/40 focus-visible:ring-brand/40"
              />
            </div>
          </div>
          <p className="text-xs text-cream/55">
            Soma = 100%. Se o gerente indicou direto, ele recebe gerente + indicador. Se um
            prestador indicou, divide nesses dois percentuais.
          </p>
          <Button
            className="bg-brand text-ink hover:bg-brand-hover"
            onClick={async () => {
              try {
                const saved = await adminPutLedgerSettings({
                  platform_fee_percent: Number(platformFee),
                  manager_fee_percent: Number(managerFee),
                  referrer_fee_percent: Number(referrerFee),
                  provider_net_percent: Number(providerNet),
                })
                setPlatformFee(String(saved.platform_fee_percent))
                setManagerFee(String(saved.manager_fee_percent))
                setReferrerFee(String(saved.referrer_fee_percent))
                setProviderNet(String(saved.provider_net_percent))
                toast.success("Ledger salvo")
              } catch (e) {
                toast.error("Erro", { description: e instanceof Error ? e.message : "Falha" })
              }
            }}
          >
            Salvar constantes
          </Button>
        </PanelSurface>

        <PanelSurface className="space-y-3 p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-extrabold">Webhooks</h2>
              <p className="text-xs text-[#7A8C7C]">
                Últimos eventos em <code className="text-[11px]">/api/webhooks/*</code>
                {webhookTotal > 0 ? ` · ${webhookTotal} no total` : ""}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="border-[#C5D4BE] bg-white"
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
            <li className="flex items-center justify-between rounded-lg border border-dashed border-[#C5D4BE] px-3 py-2">
              <span>Mercado Pago</span>
              <StatusPill
                label={meta.mpToken ? "Credenciais ok" : "Sem token"}
                tone={meta.mpToken ? "ok" : "warn"}
              />
            </li>
            <li className="flex items-center justify-between rounded-lg border border-dashed border-[#C5D4BE] px-3 py-2">
              <span>Stripe</span>
              <StatusPill
                label={meta.stripeSecret ? "Credenciais ok" : "Sem secret"}
                tone={meta.stripeSecret ? "ok" : "warn"}
              />
            </li>
          </ul>
          {webhooks.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[#C5D4BE] px-3 py-6 text-center text-sm text-[#7A8C7C]">
              Nenhum webhook registrado ainda. Quando o PSP notificar, os eventos aparecem aqui.
            </p>
          ) : (
            <div className="max-h-72 overflow-auto rounded-lg border border-[#D0DCC8]">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-[#EFF4EA] text-[10px] font-bold uppercase tracking-wide text-[#7A8C7C]">
                  <tr>
                    <th className="px-3 py-2">Quando</th>
                    <th className="px-3 py-2">PSP</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Detalhe</th>
                  </tr>
                </thead>
                <tbody>
                  {webhooks.map((w) => (
                    <tr key={w.id} className="border-t border-[#D0DCC8] bg-white">
                      <td className="whitespace-nowrap px-3 py-2 text-[#7A8C7C]">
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
                      <td className="max-w-[280px] truncate px-3 py-2 text-[#7A8C7C]" title={w.detail || ""}>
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

        <PanelSurface className="flex h-full flex-col space-y-4 p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-extrabold">Stripe</h2>
            <StatusPill
              label={meta.stripeSecret ? "online" : "off"}
              tone={meta.stripeSecret ? "ok" : "off"}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Modo</Label>
              <select
                className="flex h-10 w-full rounded-md border border-[#C5D4BE] bg-white px-3 text-sm"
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
                className="border-[#C5D4BE] bg-white"
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Secret (deixe vazio para manter)</Label>
              <Input
                type="password"
                value={stripeSecret}
                onChange={(e) => setStripeSecret(e.target.value)}
                placeholder="sk_…"
                className="border-[#C5D4BE] bg-white"
              />
            </div>
          </div>
          <Button
            variant="outline"
            className="mt-auto border-ink bg-white"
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

        <PanelSurface className="flex h-full flex-col space-y-4 p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-extrabold">Mercado Pago</h2>
            <StatusPill
              label={meta.mpToken ? "online" : "off"}
              tone={meta.mpToken ? "ok" : "off"}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Modo</Label>
              <select
                className="flex h-10 w-full rounded-md border border-[#C5D4BE] bg-white px-3 text-sm"
                value={mpMode}
                onChange={(e) => setMpMode(e.target.value)}
              >
                <option value="test">test</option>
                <option value="production">production</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label>Public key</Label>
              <Input
                value={mpPub}
                onChange={(e) => setMpPub(e.target.value)}
                className="border-[#C5D4BE] bg-white"
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Access token (deixe vazio para manter)</Label>
              <Input
                type="password"
                value={mpToken}
                onChange={(e) => setMpToken(e.target.value)}
                placeholder="APP_USR-…"
                className="border-[#C5D4BE] bg-white"
              />
            </div>
          </div>
          <Button
            variant="outline"
            className="mt-auto border-ink bg-white"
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
