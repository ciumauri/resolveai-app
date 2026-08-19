"use client"

import { PanelSurface, PanelTopBar } from "@/components/panel-shell"
import Link from "next/link"

/** Rota legada: Demandas ≠ Chamados. Hi-fi admin não tem item Demandas. */
export default function AdminDemandasLegacyPage() {
  return (
    <>
      <PanelTopBar
        title="Demandas"
        subtitle="Solicitações de serviço — fora do nav do hi-fi admin"
      />
      <PanelSurface className="max-w-xl space-y-3 p-6 text-sm text-[#57504A]">
        <p>
          <strong className="text-ink">Demanda / solicitação</strong> é o pedido
          publicado pelo contratante (matching no app). Não é o mesmo que{" "}
          <strong className="text-ink">Chamado</strong> (disputa pós-problema).
        </p>
        <p>
          No painel admin do design:{" "}
          <Link href="/admin/pedidos" className="font-semibold text-ink underline">
            Pedidos
          </Link>{" "}
          (transações pagas) e{" "}
          <Link href="/admin/chamados" className="font-semibold text-ink underline">
            Chamados
          </Link>{" "}
          (problemas com valor retido).
        </p>
      </PanelSurface>
    </>
  )
}
