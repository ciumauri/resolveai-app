import { SHOWCASE_CATEGORIES } from "../constants"

export function LandingCategories() {
  return (
    <section id="categorias" className="block">
      <div className="wrap">
        <div className="section-head">
          <span className="eyebrow">Categorias</span>
          <h2>Prestadores para o que quebra em casa</h2>
          <p>
            Se a lista abaixo não cobrir o seu caso, é só descrever no pedido — a gente direciona para
            quem resolve.
          </p>
        </div>
        <div className="cat-grid">
          {SHOWCASE_CATEGORIES.map((c) => (
            <div key={c.nm} className="cat">
              <div className="ic">{c.ic}</div>
              <div className="nm">{c.nm}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
