import Link from "next/link"
import { Button } from "@/components/ui/button"
import { PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS } from "@/lib/page-layout"
import { cn } from "@/lib/utils"

export default function HomePage() {
  return (
    <div className="relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-sky-100 via-background to-amber-50"
        aria-hidden
      />
      <section
        className={cn(
          "mx-auto flex min-h-[70vh] flex-col justify-center gap-6 py-16 sm:py-24",
          PAGE_CONTENT_MAX_CLASS,
          PAGE_GUTTER_CLASS
        )}
      >
        <p className="text-sm font-medium uppercase tracking-widest text-sky-800">Foz do Iguaçu</p>
        <h1 className="max-w-2xl text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
          resolveai-app
        </h1>
        <p className="max-w-xl text-lg text-muted-foreground">
          Serviços de manutenção, construção e instalação — com pagamento na plataforma e rede por
          indicação.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href="/solicitar">Solicitar serviço</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/cadastro">Criar conta</Link>
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          Fase 2 — solicitação, orçamento, pagamento na plataforma e split 10/10/80.
        </p>
      </section>
    </div>
  )
}
