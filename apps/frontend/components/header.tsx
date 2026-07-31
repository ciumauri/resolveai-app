"use client"

import Link from "next/link"
import { useTheme } from "next-themes"
import { useAuth } from "@/lib/contexts/auth-context"
import { Button } from "@/components/ui/button"
import { SiteLogo } from "@/components/site-logo"
import { HOME_PATH } from "@/lib/routes"
import { PAGE_CONTENT_MAX_CLASS, PAGE_GUTTER_CLASS } from "@/lib/page-layout"
import { cn } from "@/lib/utils"
import { LogOut, Moon, Sun } from "lucide-react"

export function Header() {
  const { user, logout } = useAuth()
  const { theme, setTheme } = useTheme()

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/90 backdrop-blur">
      <div
        className={cn(
          "mx-auto flex h-14 items-center justify-between gap-4",
          PAGE_CONTENT_MAX_CLASS,
          PAGE_GUTTER_CLASS
        )}
      >
        <SiteLogo href={HOME_PATH} size="header" />
        <nav className="flex flex-wrap items-center justify-end gap-1 sm:gap-2">
          {user?.role === "CONTRATANTE" && (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/solicitar">Solicitar</Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link href="/minhas-solicitacoes">Minhas</Link>
              </Button>
            </>
          )}
          {user?.role === "PRESTADOR" && (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/demandas">Demandas</Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link href="/carteira">Carteira</Link>
              </Button>
            </>
          )}
          {user?.role === "GERENTE" && (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/indicacao">Indicação</Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link href="/carteira">Carteira</Link>
              </Button>
            </>
          )}
          {user?.role === "ADMIN" && (
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin">Admin</Link>
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Alternar tema"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            <Sun className="h-4 w-4 dark:hidden" />
            <Moon className="hidden h-4 w-4 dark:block" />
          </Button>
          {user ? (
            <>
              <span className="hidden max-w-[10rem] truncate text-sm text-muted-foreground sm:inline">
                {user.email}
              </span>
              <Button type="button" variant="ghost" size="sm" onClick={() => logout()}>
                <LogOut className="mr-1 h-4 w-4" />
                Sair
              </Button>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/login">Entrar</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/cadastro">Criar conta</Link>
              </Button>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}
