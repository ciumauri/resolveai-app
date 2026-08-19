import type { LeadRole } from "../types"

type Props = {
  onJoinList: (role: LeadRole) => void
}

export function LandingHero({ onJoinList }: Props) {
  return (
    <section className="hero-panel">
      <div className="hero">
        <div>
          <span className="eyebrow">Foz do Iguaçu · em breve</span>
          <h1 style={{ marginTop: 14 }}>
            Quebrou?
            <br />
            Alguém <span className="hl">resolve</span>
            <br />
            hoje.
          </h1>
          <p>
            O marketplace de serviços de Foz do Iguaçu. Peça, receba orçamentos e pague direto no
            app — com prestadores verificados perto de você.
          </p>
          <div className="hero-ctas">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onJoinList("prestador")}
            >
              Quero prestar serviço
            </button>
            <button
              type="button"
              className="btn btn-dark"
              onClick={() => onJoinList("indicador")}
            >
              Quero indicar
            </button>
          </div>
          <div className="hero-note">
            <span className="dot" />
            A lista é para prestadores e indicadores. Cliente usa o app assim que abrir em Foz.
          </div>
        </div>

        <div className="phone" aria-hidden>
          <div className="phone-screen">
            <div className="phone-status">
              <span>9:41</span>
              <span>▮▮▮</span>
            </div>
            <div className="phone-body">
              <div className="phone-card">
                <div className="lab">Em andamento</div>
                <div className="val">Vazamento na pia</div>
                <div className="sub">2 orçamentos recebidos · aguardando você</div>
              </div>
              <div className="phone-title">O que você precisa?</div>
              <div className="chip-grid">
                <div className="chip">
                  <div className="ic">⚡</div>
                  <div className="nm">Elétrica</div>
                </div>
                <div className="chip">
                  <div className="ic">🔧</div>
                  <div className="nm">Hidráulica</div>
                </div>
                <div className="chip">
                  <div className="ic">🎨</div>
                  <div className="nm">Pintura</div>
                </div>
                <div className="chip">
                  <div className="ic">🧹</div>
                  <div className="nm">Diarista</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
