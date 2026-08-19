import Link from "next/link"

export function LandingFooter() {
  return (
    <footer className="landing-footer">
      <div className="wrap foot-row">
        <div className="logo">
          <div className="logo-mark" style={{ width: 28, height: 28, fontSize: 15, borderRadius: 8 }}>
            R
          </div>
          <span className="logo-word">Resolveaí</span>
        </div>
        <span className="muted">Marketplace de serviços · Foz do Iguaçu, PR</span>
        <span className="muted">
          © 2026 Resolveaí ·{" "}
          <Link href="/login" className="muted">
            Acessar painel
          </Link>
        </span>
      </div>
    </footer>
  )
}
