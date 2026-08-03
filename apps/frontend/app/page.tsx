import Link from "next/link"
import { Button } from "@/components/ui/button"
import { PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS } from "@/lib/page-layout"
import { cn } from "@/lib/utils"

export default function HomePage() {
  return (
    <div className="relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-[#FF5B22]/25 via-background to-[#0E6B4F]/15"
        aria-hidden
      />
      <section
        className={cn(
          "mx-auto flex min-h-[70vh] flex-col justify-center gap-6 py-16 sm:py-24",
          PAGE_CONTENT_MAX_CLASS,
          PAGE_GUTTER_CLASS
        )}
      >
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-forest">Foz do Iguaçu</p>
        <h1 className="font-display max-w-2xl text-5xl font-extrabold tracking-tight text-ink sm:text-6xl">
          Resolveaí
        </h1>
        <p className="max-w-xl text-lg text-muted-foreground">
          Peça um serviço, receba orçamentos de prestadores da cidade e pague na plataforma — split
          transparente 10/10/80.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg" className="bg-brand text-brand-foreground hover:bg-brand-hover">
            <Link href="/solicitar">Solicitar serviço</Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="border-ink">
            <Link href="/cadastro">Criar conta</Link>
          </Button>
        </div>
      </section>
    </div>
  )
}
