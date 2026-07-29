"use client"

import Link from "next/link"
import { SiteLogo } from "@/components/site-logo"
import { HOME_PATH } from "@/lib/routes"
import { PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS } from "@/lib/page-layout"
import { cn } from "@/lib/utils"

export function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="border-t border-border bg-background">
      <div className={cn("mx-auto w-full py-10 sm:py-12", PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS)}>
        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-4">
            <SiteLogo href={HOME_PATH} />
            <p className="text-sm text-muted-foreground">
              Marketplace de serviços locais. Começando em Foz do Iguaçu.
            </p>
          </div>
          <div className="space-y-4">
            <h3 className="font-semibold text-foreground">Links</h3>
            <nav className="flex flex-col space-y-2">
              <Link href={HOME_PATH} className="text-sm text-muted-foreground hover:text-foreground">
                Início
              </Link>
              <Link href="/login" className="text-sm text-muted-foreground hover:text-foreground">
                Entrar
              </Link>
              <Link href="/cadastro" className="text-sm text-muted-foreground hover:text-foreground">
                Criar conta
              </Link>
            </nav>
          </div>
          <div className="space-y-4">
            <h3 className="font-semibold text-foreground">Legal</h3>
            <nav className="flex flex-col space-y-2">
              <Link href="/termos" className="text-sm text-muted-foreground hover:text-foreground">
                Termos
              </Link>
              <Link href="/privacidade" className="text-sm text-muted-foreground hover:text-foreground">
                Privacidade
              </Link>
              <Link href="/suporte" className="text-sm text-muted-foreground hover:text-foreground">
                Suporte
              </Link>
            </nav>
          </div>
        </div>
        <p className="mt-10 text-xs text-muted-foreground">
          © {currentYear} resolveai-app. Todos os direitos reservados.
        </p>
      </div>
    </footer>
  )
}
