import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { PAGE_SHELL_CLASS } from "@/lib/page-layout"

type PageShellProps = {
  children: ReactNode
  className?: string
  /** Header já está no layout raiz — default false evita duplicar. */
  showHeader?: boolean
}

export function PageShell({ children, className, showHeader: _showHeader = false }: PageShellProps) {
  return <div className={cn(PAGE_SHELL_CLASS, className)}>{children}</div>
}
