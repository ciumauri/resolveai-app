"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import type { LeadRole } from "../types"

type Props = {
  onJoinList: (role?: LeadRole) => void
}

const NAV_ITEMS = [
  { href: "#como-funciona", label: "Como funciona" },
  { href: "#categorias", label: "Categorias" },
  { href: "#modelo", label: "O modelo" },
  { href: "#prestadores", label: "Sou prestador" },
] as const

export function LandingHeader({ onJoinList }: Props) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : ""
    return () => {
      document.body.style.overflow = ""
    }
  }, [open])

  const close = () => setOpen(false)

  const join = (role?: LeadRole) => {
    close()
    onJoinList(role)
  }

  return (
    <header className="landing-header">
      <div className="wrap">
        <nav>
          <Link href="/" className="logo" onClick={close}>
            <div className="logo-mark">R</div>
            <span className="logo-word">Resolveaí</span>
          </Link>
          <div className="nav-links">
            {NAV_ITEMS.map((item) => (
              <a key={item.href} href={item.href}>
                {item.label}
              </a>
            ))}
          </div>
          <div className="nav-actions">
            <Link href="/login" className="btn btn-outline nav-cta">
              Entrar no painel
            </Link>
            <button
              type="button"
              className="btn btn-dark nav-cta"
              onClick={() => join("prestador")}
            >
              Entrar na lista
            </button>
          </div>
          <button
            type="button"
            className={`nav-burger${open ? " open" : ""}`}
            aria-label={open ? "Fechar menu" : "Abrir menu"}
            aria-expanded={open}
            aria-controls="landing-mobile-menu"
            onClick={() => setOpen((v) => !v)}
          >
            <span />
            <span />
            <span />
          </button>
        </nav>
      </div>

      {open ? (
        <div className="nav-drawer" id="landing-mobile-menu">
          <button type="button" className="nav-drawer-backdrop" aria-label="Fechar menu" onClick={close} />
          <div className="nav-drawer-panel">
            {NAV_ITEMS.map((item) => (
              <a key={item.href} href={item.href} onClick={close}>
                {item.label}
              </a>
            ))}
            <Link href="/login" className="btn btn-outline" onClick={close}>
              Entrar no painel
            </Link>
            <button type="button" className="btn btn-dark" onClick={() => join("prestador")}>
              Entrar na lista
            </button>
          </div>
        </div>
      ) : null}
    </header>
  )
}
