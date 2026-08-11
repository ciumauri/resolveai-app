"use client"

import { useEffect, useState } from "react"
import { PanelSurface, PanelTopBar } from "@/components/panel-shell"
import { getMyInvite } from "@/lib/api/services"
import { toast } from "@/lib/utils/toast"
import { Button } from "@/components/ui/button"

export default function GerenteConvidarPage() {
  const [code, setCode] = useState("")
  const [message, setMessage] = useState("")
  const [whatsapp, setWhatsapp] = useState("")

  useEffect(() => {
    getMyInvite()
      .then((inv) => {
        setCode(inv.code)
        setMessage(inv.message)
        setWhatsapp(inv.whatsapp_url)
      })
      .catch((e) => toast.error("Erro", { description: e.message }))
  }, [])

  return (
    <>
      <PanelTopBar title="Convidar prestador" subtitle="WhatsApp + código de indicação" />

      <div className="mx-auto max-w-xl space-y-4">
        <PanelSurface className="space-y-3 p-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-brand">Código</p>
          <p className="font-display text-4xl font-black tracking-[0.16em]">{code || "…"}</p>
          <Button
            type="button"
            variant="outline"
            className="border-ink bg-white"
            onClick={() => {
              if (code) {
                void navigator.clipboard.writeText(code)
                toast.success("Código copiado")
              }
            }}
          >
            Copiar código
          </Button>
        </PanelSurface>

        <PanelSurface className="space-y-3 p-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7A8C7C]">
            Mensagem
          </p>
          <p className="text-sm leading-relaxed text-ink/80">{message || "…"}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              className="border-ink bg-white"
              onClick={() => {
                if (message) {
                  void navigator.clipboard.writeText(message)
                  toast.success("Mensagem copiada")
                }
              }}
            >
              Copiar texto
            </Button>
            <Button
              type="button"
              variant="outline"
              className="border-ink bg-white"
              onClick={() => {
                const link =
                  message.match(/https?:\/\/\S+/)?.[0] ||
                  (code ? `${window.location.origin}/entrar?codigo=${code}` : "")
                if (link) {
                  void navigator.clipboard.writeText(link)
                  toast.success("Link copiado")
                }
              }}
            >
              Copiar link
            </Button>
            {whatsapp && (
              <Button asChild className="bg-forest hover:bg-forest/90">
                <a href={whatsapp} target="_blank" rel="noreferrer">
                  Abrir WhatsApp
                </a>
              </Button>
            )}
          </div>
        </PanelSurface>
      </div>
    </>
  )
}
