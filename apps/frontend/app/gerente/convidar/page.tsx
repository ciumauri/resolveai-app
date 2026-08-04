"use client"

import { useEffect, useState } from "react"
import { PanelTopBar } from "@/components/panel-shell"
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
      <PanelTopBar title="Convidar prestador" subtitle="WhatsApp + código" />

      <div className="mx-auto max-w-xl space-y-4">
        <section className="resolve-card !rounded-[14px] space-y-3 p-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-brand">Código</p>
          <p className="font-display text-4xl font-black tracking-[0.16em]">{code || "…"}</p>
          <Button
            type="button"
            variant="outline"
            className="border-ink"
            onClick={() => {
              if (code) {
                void navigator.clipboard.writeText(code)
                toast.success("Código copiado")
              }
            }}
          >
            Copiar código
          </Button>
        </section>

        <section className="resolve-card !rounded-[14px] space-y-3 p-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8A827A]">
            Mensagem
          </p>
          <p className="text-sm leading-relaxed text-ink/80">{message || "…"}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              className="border-ink"
              onClick={() => {
                if (message) {
                  void navigator.clipboard.writeText(message)
                  toast.success("Mensagem copiada")
                }
              }}
            >
              Copiar texto
            </Button>
            {whatsapp && (
              <Button asChild className="bg-forest hover:bg-forest/90">
                <a href={whatsapp} target="_blank" rel="noreferrer">
                  Abrir WhatsApp
                </a>
              </Button>
            )}
          </div>
        </section>
      </div>
    </>
  )
}
