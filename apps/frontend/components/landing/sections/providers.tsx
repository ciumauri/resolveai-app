import { PROVIDER_CARDS } from "../constants"
import type { LeadRole } from "../types"

type Props = {
  onJoinList: (role: LeadRole) => void
}

export function LandingProviders({ onJoinList }: Props) {
  return (
    <section id="prestadores" className="prestadores block">
      <div className="wrap">
        <div className="section-head">
          <span className="eyebrow">Para prestadores</span>
          <h2>Prestador não paga mensalidade. Só recebe.</h2>
          <p>
            O cadastro é por indicação: alguém que já está na rede precisa te convidar. Isso mantém a
            qualidade — e faz o indicador ganhar junto com você.
          </p>
        </div>
        <div className="provider-grid">
          {PROVIDER_CARDS.map((card) => (
            <div key={card.title} className="provider-card">
              <div className="ic">{card.ic}</div>
              <h4>{card.title}</h4>
              <p>{card.body}</p>
            </div>
          ))}
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => onJoinList("prestador")}
        >
          Quero ser prestador
        </button>
      </div>
    </section>
  )
}
