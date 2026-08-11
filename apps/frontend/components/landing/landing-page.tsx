"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import "./landing.css"

type LeadRole = "cliente" | "prestador" | "indicador"

type Lead = {
  nome: string
  whatsapp: string
  bairro: string
  papel: LeadRole
  categoria: string | null
  criadoEm: string
}

const LEAD_STORAGE_KEY = "resolveai_waitlist_leads"
const LEAD_BASE_COUNT = 38

const CATEGORIES = [
  { ic: "⚡", nm: "Elétrica" },
  { ic: "🔧", nm: "Hidráulica" },
  { ic: "🎨", nm: "Pintura" },
  { ic: "🪚", nm: "Montagem" },
  { ic: "🧱", nm: "Reformas" },
  { ic: "🌿", nm: "Jardinagem" },
  { ic: "🧹", nm: "Diarista" },
  { ic: "❄️", nm: "Ar-condicionado" },
  { ic: "🔑", nm: "Chaveiro" },
  { ic: "➕", nm: "Outros" },
] as const

function readLeads(): Lead[] {
  if (typeof window === "undefined") return []
  try {
    const raw = localStorage.getItem(LEAD_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Lead[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function maskWhatsapp(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11)
  if (digits.length <= 2) return digits.length ? `(${digits}` : ""
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 3)} ${digits.slice(3, 7)}-${digits.slice(7)}`
}

export function LandingPage() {
  const [role, setRole] = useState<LeadRole>("cliente")
  const [nome, setNome] = useState("")
  const [whatsapp, setWhatsapp] = useState("")
  const [bairro, setBairro] = useState("")
  const [categoria, setCategoria] = useState("")
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [leadCount, setLeadCount] = useState(LEAD_BASE_COUNT)

  useEffect(() => {
    setLeadCount(LEAD_BASE_COUNT + readLeads().length)
  }, [done])

  const selectRole = (next: LeadRole) => {
    setRole(next)
    if (next !== "prestador") setCategoria("")
  }

  const scrollToLead = (next?: LeadRole) => {
    if (next) selectRole(next)
    document.getElementById("lead")?.scrollIntoView({ behavior: "smooth" })
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nome.trim() || !whatsapp.trim()) {
      setError(true)
      return
    }
    setError(false)
    setBusy(true)

    const lead: Lead = {
      nome: nome.trim(),
      whatsapp: whatsapp.trim(),
      bairro: bairro.trim(),
      papel: role,
      categoria: role === "prestador" ? categoria || null : null,
      criadoEm: new Date().toISOString(),
    }

    try {
      const existing = readLeads()
      localStorage.setItem(LEAD_STORAGE_KEY, JSON.stringify([...existing, lead]))
    } catch {
      /* ignore quota */
    }

    setBusy(false)
    setDone(true)
  }

  const countLabel = useMemo(() => String(leadCount), [leadCount])

  return (
    <div className="landing-root">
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
              <button type="button" className="btn btn-dark nav-cta" onClick={() => scrollToLead()}>
                Entrar na lista
              </button>
            </div>
          </nav>
        </div>
      </header>

      <main>
        <section className="hero wrap" style={{ paddingBottom: 0 }}>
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
              <button type="button" className="btn btn-primary" onClick={() => scrollToLead("cliente")}>
                Quero contratar
              </button>
              <button type="button" className="btn btn-dark" onClick={() => scrollToLead("prestador")}>
                Quero prestar serviço
              </button>
            </div>
            <div className="hero-note">
              <span className="dot" />
              Ainda não abrimos em Foz — a lista garante seu lugar na fila.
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
                    <div className="ic">🪚</div>
                    <div className="nm">Montagem</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="trust wrap">
          <div className="trust-row">
            <div className="trust-item">
              <div className="n">80%</div>
              <div className="l">Fica com o prestador</div>
            </div>
            <div className="trust-div" />
            <div className="trust-item">
              <div className="n">10min</div>
              <div className="l">Tempo médio p/ 1º orçamento*</div>
            </div>
            <div className="trust-div" />
            <div className="trust-item">
              <div className="n">10+</div>
              <div className="l">Categorias de serviço no lançamento</div>
            </div>
            <div className="trust-div" />
            <div className="trust-item">
              <div className="n">PIX</div>
              <div className="l">Saque e cadastro de indicador</div>
            </div>
          </div>
        </section>

        <section id="como-funciona" className="block wrap">
          <div className="section-head">
            <span className="eyebrow">Como funciona</span>
            <h2>Do problema ao serviço feito, em 4 passos</h2>
          </div>
          <div className="steps">
            <div className="step">
              <div className="num">01</div>
              <h3>Descreva o problema</h3>
              <p>
                Conte o que precisa, mande fotos e diga a urgência: hoje, essa semana ou sem pressa.
              </p>
            </div>
            <div className="step">
              <div className="num">02</div>
              <h3>Receba orçamentos</h3>
              <p>
                Prestadores verificados da sua região respondem com preço e prazo, muitas vezes em
                minutos.
              </p>
            </div>
            <div className="step">
              <div className="num">03</div>
              <h3>Escolha e pague no app</h3>
              <p>
                Compare preço e avaliação. O pagamento fica protegido até o serviço ser concluído.
              </p>
            </div>
            <div className="step">
              <div className="num">04</div>
              <h3>Confirme e avalie</h3>
              <p>
                Serviço feito, você confirma e avalia. O prestador recebe na hora, direto no PIX.
              </p>
            </div>
          </div>
        </section>

        <section id="categorias" className="block wrap">
          <div className="section-head">
            <span className="eyebrow">Categorias</span>
            <h2>Prestadores para o que quebra em casa</h2>
            <p>
              Se a lista abaixo não cobrir o seu caso, é só descrever no pedido — a gente direciona
              para quem resolve.
            </p>
          </div>
          <div className="cat-grid">
            {CATEGORIES.map((c) => (
              <div key={c.nm} className="cat">
                <div className="ic">{c.ic}</div>
                <div className="nm">{c.nm}</div>
              </div>
            ))}
          </div>
        </section>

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
                <div className="split-item hi">
                  <div className="split-pct">80%</div>
                  <div className="split-copy">
                    <h4>Prestador</h4>
                    <p>
                      Sem mensalidade. O valor combinado no orçamento é o que cai na conta, menos a
                      taxa de serviço.
                    </p>
                  </div>
                </div>
                <div className="split-item">
                  <div className="split-pct">10%</div>
                  <div className="split-copy">
                    <h4>Indicador</h4>
                    <p>
                      Quem convida um prestador de confiança para a rede ganha uma fatia de cada
                      serviço que essa pessoa realizar.
                    </p>
                  </div>
                </div>
                <div className="split-item">
                  <div className="split-pct">10%</div>
                  <div className="split-copy">
                    <h4>Plataforma</h4>
                    <p>
                      Cobre verificação de documentos, suporte, mediação de chamados e o pagamento
                      protegido.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="prestadores" className="prestadores block">
          <div className="wrap">
            <div className="section-head">
              <span className="eyebrow">Para prestadores</span>
              <h2>Prestador não paga mensalidade. Só recebe.</h2>
              <p>
                O cadastro é por indicação: alguém que já está na rede precisa te convidar. Isso
                mantém a qualidade — e faz o indicador ganhar junto com você.
              </p>
            </div>
            <div className="provider-grid">
              <div className="provider-card">
                <div className="ic">📨</div>
                <h4>Entra por convite</h4>
                <p>
                  Peça um código de indicação a quem já trabalha pela plataforma, ou entre na lista
                  abaixo para ser chamado no lançamento.
                </p>
              </div>
              <div className="provider-card">
                <div className="ic">📍</div>
                <h4>Pedidos perto de você</h4>
                <p>
                  Escolha suas categorias e sua área de atuação em Foz. Você só vê demandas que fazem
                  sentido pra sua rotina.
                </p>
              </div>
              <div className="provider-card">
                <div className="ic">💸</div>
                <h4>Saque via PIX</h4>
                <p>
                  O que você recebe é seu. Peça o saque quando quiser, direto na carteira do app.
                </p>
              </div>
            </div>
            <button type="button" className="btn btn-primary" onClick={() => scrollToLead("prestador")}>
              Quero ser prestador
            </button>
          </div>
        </section>

        <section id="lead" className="block">
          <div className="wrap">
            <div className="lead-panel">
              <div className="lead-side">
                <span className="eyebrow">Lista de espera</span>
                <h2>Foz do Iguaçu entra primeiro</h2>
                <p>
                  Deixe seu contato e diga qual é o seu papel. A gente avisa no WhatsApp assim que
                  abrir na sua região — sem spam, sem mensalidade escondida.
                </p>
                <div className="lead-count">
                  <span>👥</span>
                  <span>
                    <span className="n">{countLabel}</span> pessoas já entraram na lista
                  </span>
                </div>
              </div>

              <div>
                {done ? (
                  <div className="success">
                    <div className="ic">📣</div>
                    <h3>Prontinho, você tá na lista</h3>
                    <p>
                      A gente chama no WhatsApp assim que o Resolveaí abrir em Foz do Iguaçu.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={onSubmit}>
                    {error ? (
                      <div className="error-msg">Preencha nome e WhatsApp para continuar.</div>
                    ) : null}

                    <div className="tabs" role="tablist">
                      {(
                        [
                          ["cliente", "Sou cliente"],
                          ["prestador", "Sou prestador"],
                          ["indicador", "Quero indicar"],
                        ] as const
                      ).map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          role="tab"
                          aria-selected={role === id}
                          className={`tab${role === id ? " active" : ""}`}
                          onClick={() => selectRole(id)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    <div className="field-row">
                      <div className="field">
                        <label htmlFor="nome">Nome</label>
                        <input
                          id="nome"
                          type="text"
                          placeholder="Seu nome"
                          autoComplete="name"
                          value={nome}
                          onChange={(e) => setNome(e.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="whatsapp">WhatsApp</label>
                        <input
                          id="whatsapp"
                          type="tel"
                          placeholder="(45) 9 9999-9999"
                          autoComplete="tel"
                          value={whatsapp}
                          onChange={(e) => setWhatsapp(maskWhatsapp(e.target.value))}
                        />
                      </div>
                    </div>

                    <div className="field">
                      <label htmlFor="bairro">Bairro / região em Foz do Iguaçu</label>
                      <input
                        id="bairro"
                        type="text"
                        placeholder="Ex: Centro, Jardim América, Três Lagoas..."
                        value={bairro}
                        onChange={(e) => setBairro(e.target.value)}
                      />
                    </div>

                    {role === "prestador" ? (
                      <div className="field">
                        <label htmlFor="categoria">Categoria de serviço que você presta</label>
                        <select
                          id="categoria"
                          value={categoria}
                          onChange={(e) => setCategoria(e.target.value)}
                        >
                          <option value="">Selecione</option>
                          <option>Elétrica</option>
                          <option>Hidráulica</option>
                          <option>Pintura</option>
                          <option>Montagem de móveis</option>
                          <option>Reformas</option>
                          <option>Jardinagem</option>
                          <option>Diarista / limpeza</option>
                          <option>Ar-condicionado</option>
                          <option>Chaveiro</option>
                          <option>Outra</option>
                        </select>
                      </div>
                    ) : null}

                    <button type="submit" className="btn btn-primary submit-btn" disabled={busy}>
                      {busy ? "Enviando..." : "Quero entrar na lista"}
                    </button>
                    <div className="form-note">
                      Ao enviar, você concorda em ser contatado pelo Resolveaí sobre o lançamento em
                      Foz do Iguaçu.
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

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
    </div>
  )
}
