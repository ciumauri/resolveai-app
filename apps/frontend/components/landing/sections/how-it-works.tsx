import { HOW_IT_WORKS_STEPS } from "../constants"

export function LandingHowItWorks() {
  return (
    <section id="como-funciona" className="block">
      <div className="wrap">
        <div className="section-head">
          <span className="eyebrow">Como funciona</span>
          <h2>Do problema ao serviço feito, em 4 passos</h2>
        </div>
        <div className="steps">
          {HOW_IT_WORKS_STEPS.map((step) => (
            <div key={step.num} className="step">
              <div className="num">{step.num}</div>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
