import { TRUST_ITEMS } from "../constants"

export function LandingTrust() {
  return (
    <section className="trust">
      <div className="wrap">
        <div className="trust-row">
          {TRUST_ITEMS.flatMap((item, index) => [
            ...(index > 0
              ? [<div key={`div-${item.n}`} className="trust-div" />]
              : []),
            <div key={item.l} className="trust-item">
              <div className="n">{item.n}</div>
              <div className="l">{item.l}</div>
            </div>,
          ])}
        </div>
      </div>
    </section>
  )
}
