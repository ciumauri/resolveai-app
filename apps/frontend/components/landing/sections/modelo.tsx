import { MODEL_SPLITS } from "../constants"

export function LandingModelo() {
  return (
    <section id="modelo" className="modelo block">
      <div className="wrap">
        <div className="section-head">
          <span className="eyebrow">O modelo</span>
          <h2>Todo real dividido de forma justa</h2>
        </div>
        <div className="modelo-grid">
          <div className="receipt">
            <div className="receipt-head">
              <div className="t1">RESOLVEAÍ · RECIBO</div>
              <div className="t2">Pedido #1042 · Hidráulica · Foz do Iguaçu</div>
            </div>
            <div className="receipt-row">
              <span>Vazamento no sifão da pia</span>
              <span>R$ 100,00</span>
            </div>
            <div className="receipt-row">
              <span>
                Prestador
                <span className="tag">quem faz o serviço</span>
              </span>
              <span>R$ 80,00</span>
            </div>
            <div className="receipt-row">
              <span>
                Indicador
                <span className="tag">quem te trouxe pra rede</span>
              </span>
              <span>R$ 10,00</span>
            </div>
            <div className="receipt-row">
              <span>
                Plataforma
                <span className="tag">verificação e suporte</span>
              </span>
              <span>R$ 10,00</span>
            </div>
            <div className="receipt-row total">
              <span>Total pago</span>
              <span>R$ 100,00</span>
            </div>
          </div>
          <div className="split-list">
            {MODEL_SPLITS.map((split) => (
              <div key={split.title} className={`split-item${split.highlight ? " hi" : ""}`}>
                <div className="split-pct">{split.pct}</div>
                <div className="split-copy">
                  <h4>{split.title}</h4>
                  <p>{split.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
