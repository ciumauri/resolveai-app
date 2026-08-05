"use client"

import Link from "next/link"
import { PanelSurface, PanelTopBar } from "@/components/panel-shell"
import { Button } from "@/components/ui/button"

/** D6 — fila de verificação (Fase 4b). Shell alinhado ao hi-fi até KYC existir. */
export default function AdminVerificacaoPage() {
  return (
    <>
      <PanelTopBar
        title="Verificação"
        subtitle="Fila de documentos dos prestadores · Fase 4b"
      />
      <PanelSurface className="space-y-4 p-8 text-center">
        <p className="text-sm text-[#8A827A]">
          Aprovação de CPF, documento e selfie entra com o onboarding KYC (B7–B10). Enquanto isso,
          prestadores orçam sem gate de verificação.
        </p>
        <Button asChild variant="outline" className="border-[#D4CDC2] bg-white">
          <Link href="/admin/usuarios">Ver usuários</Link>
        </Button>
      </PanelSurface>
    </>
  )
}
