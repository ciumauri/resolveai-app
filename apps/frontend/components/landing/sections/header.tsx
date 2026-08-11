import Link from "next/link"
import type { LeadRole } from "../types"

type Props = {
  onJoinList: (role?: LeadRole) => void
}

export function LandingHeader({ onJoinList }: Props) {
  return (
    <header className="landing-header">
      <div className="wrap">
        <nav>
          <Link href="/" className="logo">
            <div className="logo-mark">R</div>
            <span className="logo-word">Resolveaí</span>
          </Link>
          <div className="nav-links">
            <a href="#como-funciona">Como funciona</a>
            <a href="#categorias">Categorias</a>
            <a href="#modelo">O modelo</a>
            <a href="#prestadores">Sou prestador</a>
          </div>
          <div className="nav-actions">
            <Link href="/login" className="btn btn-outline nav-cta">
              Entrar no painel
            </Link>
            <button
              type="button"
              className="btn btn-dark nav-cta"
              onClick={() => onJoinList("prestador")}
            >
              Entrar na lista
            </button>
          </div>
        </nav>
      </div>
    </header>
  )
}
