"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { useAuth } from "@/lib/contexts/auth-context"
import { PageHero } from "@/components/page-hero"
import { PageShell } from "@/components/page-shell"
import { PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS } from "@/lib/page-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  acceptQuote,
  checkoutPix,
  createQuote,
  getOrderForRequest,
  getServiceRequest,
  listQuotes,
  payManual,
  previewFee,
  type ServiceOrder,
  type ServiceQuote,
  type ServiceRequest,
} from "@/lib/api/services"
import { toast } from "@/lib/utils/toast"
import { cn } from "@/lib/utils"

export default function SolicitacaoDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { user, isLoading: authLoading } = useAuth()
  const router = useRouter()
  const [req, setReq] = useState<ServiceRequest | null>(null)
  const [quotes, setQuotes] = useState<ServiceQuote[]>([])
  const [amount, setAmount] = useState("")
  const [message, setMessage] = useState("")
  const [order, setOrder] = useState<ServiceOrder | null>(null)
  const [busy, setBusy] = useState(false)
  const [pixFirst, setPixFirst] = useState("")
  const [pixLast, setPixLast] = useState("")
  const [pixDoc, setPixDoc] = useState("")
  const [pixQr, setPixQr] = useState<string | null>(null)
  const [pixCopy, setPixCopy] = useState<string | null>(null)
  const [feePreview, setFeePreview] = useState<{
    platform_fee: string
    referral_fee: string
    provider_net: string
  } | null>(null)

  const load = async () => {
    const r = await getServiceRequest(id)
    setReq(r)
    const q = await listQuotes(id)
    setQuotes(q)
    if (r.status === "AWAITING_PAYMENT" || r.status === "PAID") {
      try {
        const o = await getOrderForRequest(id)
        setOrder(o)
      } catch {
        /* pedido ainda não existe */
      }
    }
  }

  useEffect(() => {
    if (!authLoading && !user) router.push("/login")
  }, [authLoading, user, router])

  useEffect(() => {
    if (!id || !user) return
    load().catch((e) => toast.error("Erro", { description: e.message }))
  }, [id, user])

  useEffect(() => {
    const n = Number(amount)
    if (!n || n <= 0) {
      setFeePreview(null)
      return
    }
    const t = setTimeout(() => {
      previewFee(n)
        .then((f) =>
          setFeePreview({
            platform_fee: String(f.platform_fee),
            referral_fee: String(f.referral_fee),
            provider_net: String(f.provider_net),
          })
        )
        .catch(() => setFeePreview(null))
    }, 300)
    return () => clearTimeout(t)
  }, [amount])

  const isContratante = user?.role === "CONTRATANTE" || user?.role === "ADMIN"
  const isPrestador = user?.role === "PRESTADOR"

  const onQuote = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await createQuote(id, { amount: Number(amount), message: message || undefined })
      toast.success("Orçamento enviado")
      setAmount("")
      setMessage("")
      await load()
    } catch (err) {
      toast.error("Erro", { description: err instanceof Error ? err.message : "Falha" })
    } finally {
      setBusy(false)
    }
  }

  const onAccept = async (quoteId: string) => {
    setBusy(true)
    try {
      const o = await acceptQuote(id, quoteId)
      setOrder(o)
      toast.success("Orçamento aceito — pague na plataforma")
      await load()
    } catch (err) {
      toast.error("Erro", { description: err instanceof Error ? err.message : "Falha" })
    } finally {
      setBusy(false)
    }
  }

  const onPay = async () => {
    if (!order) return
    setBusy(true)
    try {
      const paid = await payManual(order.id)
      setOrder(paid)
      toast.success("Pagamento confirmado", {
        description: `Split: plataforma R$ ${paid.platform_fee} · indicação R$ ${paid.referral_fee} · prestador R$ ${paid.provider_net}`,
      })
      await load()
    } catch (err) {
      toast.error("Erro", { description: err instanceof Error ? err.message : "Falha" })
    } finally {
      setBusy(false)
    }
  }

  const onPix = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!order) return
    setBusy(true)
    try {
      const res = await checkoutPix(order.id, {
        payer_first_name: pixFirst,
        payer_last_name: pixLast,
        payer_document_type: "CPF",
        payer_document_number: pixDoc,
      })
      setPixQr(res.qr_code_base64 || null)
      setPixCopy(res.qr_code || null)
      toast.success("PIX gerado", { description: "Pague no app do banco. O status atualiza via webhook." })
    } catch (err) {
      toast.error("PIX indisponível", {
        description: err instanceof Error ? err.message : "Use pagamento manual se o gateway não estiver configurado.",
      })
    } finally {
      setBusy(false)
    }
  }

  if (!req) {
    return (
      <PageShell>
        <PageHero title="Solicitação" description="Carregando…" />
      </PageShell>
    )
  }

  return (
    <PageShell>
      <PageHero
        title={req.category_name || "Solicitação"}
        description={`${req.city_name || ""} · ${req.status}`}
      />
      <div className={cn("mx-auto space-y-6 py-8", PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS)}>
        <Card>
          <CardHeader>
            <CardTitle>Detalhes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {req.title && (
              <p>
                <strong>Título:</strong> {req.title}
              </p>
            )}
            <p>
              <strong>Endereço:</strong> {req.address_text}
              {req.neighborhood ? ` · ${req.neighborhood}` : ""}
            </p>
            <p>
              <strong>Urgência:</strong>{" "}
              {req.urgency === "TODAY" ? "Hoje" : req.urgency === "THIS_WEEK" ? "Esta semana" : "Flexível"}
            </p>
            <p>
              <strong>Descrição:</strong> {req.description}
            </p>
            {typeof req.notified_count === "number" && (
              <p className="text-forest">
                {req.notified_count} prestador(es) notificado(s)
              </p>
            )}
          </CardContent>
        </Card>

        {isPrestador && (req.status === "OPEN" || req.status === "QUOTED") && (
          <Card>
            <CardHeader>
              <CardTitle>Enviar orçamento</CardTitle>
            </CardHeader>
            <CardContent>
              <form className="space-y-3" onSubmit={onQuote}>
                <div className="space-y-2">
                  <Label>Valor (R$)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="1"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Mensagem</Label>
                  <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} />
                </div>
                {feePreview && (
                  <div className="rounded-md border border-ink/20 bg-sand/40 p-3 text-xs space-y-1">
                    <p>Você recebe: R$ {Number(feePreview.provider_net).toFixed(2)}</p>
                    <p className="text-muted-foreground">
                      Plataforma R$ {Number(feePreview.platform_fee).toFixed(2)} · Indicação R${" "}
                      {Number(feePreview.referral_fee).toFixed(2)}
                    </p>
                  </div>
                )}
                <Button type="submit" disabled={busy} className="bg-brand hover:bg-brand-hover">
                  Enviar
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Orçamentos</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {quotes.length === 0 && <p className="text-sm text-muted-foreground">Nenhum orçamento ainda.</p>}
            {quotes.map((q) => (
              <div
                key={q.id}
                className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-3 last:border-0"
              >
                <div className="text-sm">
                  <p className="font-medium">R$ {Number(q.amount).toFixed(2)}</p>
                  <p className="text-muted-foreground">
                    {q.prestador_email || q.prestador_id} · {q.status}
                  </p>
                  {q.message && <p className="mt-1">{q.message}</p>}
                </div>
                {isContratante && q.status === "PENDING" && (
                  <Button size="sm" disabled={busy} onClick={() => onAccept(q.id)}>
                    Aceitar
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        {(order || req.status === "AWAITING_PAYMENT" || req.status === "PAID") && isContratante && (
          <Card>
            <CardHeader>
              <CardTitle>Pagamento</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {order && (
                <p className="text-sm">
                  Total R$ {Number(order.gross_amount).toFixed(2)} · status {order.payment_status}
                </p>
              )}
              {order?.payment_status === "PENDING" && (
                <>
                  <form className="space-y-3 rounded-md border border-border p-3" onSubmit={onPix}>
                    <p className="text-sm font-medium">PIX (Mercado Pago)</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Input
                        placeholder="Nome"
                        value={pixFirst}
                        onChange={(e) => setPixFirst(e.target.value)}
                        required
                      />
                      <Input
                        placeholder="Sobrenome"
                        value={pixLast}
                        onChange={(e) => setPixLast(e.target.value)}
                        required
                      />
                    </div>
                    <Input
                      placeholder="CPF (somente números)"
                      value={pixDoc}
                      onChange={(e) => setPixDoc(e.target.value)}
                      required
                    />
                    <Button type="submit" disabled={busy}>
                      Gerar PIX
                    </Button>
                    {pixQr && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        alt="QR Code PIX"
                        className="mx-auto h-48 w-48"
                        src={`data:image/png;base64,${pixQr}`}
                      />
                    )}
                    {pixCopy && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          void navigator.clipboard.writeText(pixCopy)
                          toast.success("Código PIX copiado")
                        }}
                      >
                        Copiar código PIX
                      </Button>
                    )}
                  </form>
                  <Button variant="secondary" disabled={busy} onClick={onPay}>
                    Confirmar pagamento manual (sandbox)
                  </Button>
                </>
              )}
              {order?.payment_status === "PAID" && (
                <p className="text-sm text-green-700">
                  Pago. Plataforma R$ {Number(order.platform_fee).toFixed(2)} · Indicação R${" "}
                  {Number(order.referral_fee).toFixed(2)} · Prestador R${" "}
                  {Number(order.provider_net).toFixed(2)}
                </p>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </PageShell>
  )
}
