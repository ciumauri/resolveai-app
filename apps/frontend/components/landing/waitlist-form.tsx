"use client"

import { useEffect, useState } from "react"
import {
  LEAD_BASE_COUNT,
  MAX_PRESTADOR_CATEGORIES,
  PRESTADOR_CATEGORIES,
} from "./constants"
import type { Lead, LeadRole } from "./types"
import { countLeads, maskWhatsapp, saveLead } from "./waitlist"

const ROLE_TABS: { id: LeadRole; label: string }[] = [
  { id: "prestador", label: "Sou prestador" },
  { id: "indicador", label: "Quero indicar" },
]

type Props = {
  role: LeadRole
  onRoleChange: (role: LeadRole) => void
}

export function WaitlistForm({ role, onRoleChange }: Props) {
  const [nome, setNome] = useState("")
  const [whatsapp, setWhatsapp] = useState("")
  const [bairro, setBairro] = useState("")
  const [categorias, setCategorias] = useState<string[]>([])
  const [indicadoNome, setIndicadoNome] = useState("")
  const [indicadoWhatsapp, setIndicadoWhatsapp] = useState("")
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [leadCount, setLeadCount] = useState(LEAD_BASE_COUNT)

  useEffect(() => {
    setLeadCount(countLeads())
  }, [done])

  useEffect(() => {
    if (role !== "prestador") setCategorias([])
    if (role !== "indicador") {
      setIndicadoNome("")
      setIndicadoWhatsapp("")
    }
  }, [role])

  const toggleCategoria = (name: string) => {
    setCategorias((prev) => {
      if (prev.includes(name)) return prev.filter((c) => c !== name)
      if (prev.length >= MAX_PRESTADOR_CATEGORIES) return prev
      return [...prev, name]
    })
  }

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const missingSelf = !nome.trim() || !whatsapp.trim()
    const missingIndicado =
      role === "indicador" && (!indicadoNome.trim() || !indicadoWhatsapp.trim())
    if (missingSelf || missingIndicado) {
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
      categorias: role === "prestador" ? categorias : [],
      indicadoNome: role === "indicador" ? indicadoNome.trim() : null,
      indicadoWhatsapp: role === "indicador" ? indicadoWhatsapp.trim() : null,
      criadoEm: new Date().toISOString(),
    }

    try {
      saveLead(lead)
    } catch {
      /* ignore quota */
    }

    setBusy(false)
    setDone(true)
  }

  return (
    <section id="lead" className="lead block">
      <div className="wrap">
        <div className="lead-panel">
          <div className="lead-side">
            <span className="eyebrow">Lista de espera</span>
            <h2>Prestadores e indicadores entram primeiro</h2>
            <p>
              Deixe seu contato. A gente avisa no WhatsApp no lançamento em Foz — sem spam, sem
              mensalidade escondida. Cliente não precisa de fila: o app abre direto pra pedir
              serviço.
            </p>
            <div className="lead-count">
              <span>👥</span>
              <span>
                <span className="n">{leadCount}</span> pessoas já entraram na lista
              </span>
            </div>
          </div>

          <div>
            {done ? (
              <div className="success">
                <div className="ic">📣</div>
                <h3>Prontinho, você tá na lista</h3>
                <p>A gente chama no WhatsApp assim que o Resolveaí abrir em Foz do Iguaçu.</p>
              </div>
            ) : (
              <form onSubmit={onSubmit}>
                {error ? (
                  <div className="error-msg">
                    {role === "indicador"
                      ? "Preencha seus dados e os do indicado (nome e WhatsApp)."
                      : "Preencha nome e WhatsApp para continuar."}
                  </div>
                ) : null}

                <div className="tabs" role="tablist">
                  {ROLE_TABS.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={role === tab.id}
                      className={`tab${role === tab.id ? " active" : ""}`}
                      onClick={() => onRoleChange(tab.id)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {role === "indicador" ? (
                  <div className="form-section-label">Seus dados (quem indica)</div>
                ) : null}

                <div className="field-row">
                  <div className="field">
                    <label htmlFor="nome">{role === "indicador" ? "Seu nome" : "Nome"}</label>
                    <input
                      id="nome"
                      type="text"
                      placeholder={role === "indicador" ? "Nome de quem indica" : "Seu nome"}
                      autoComplete="name"
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="whatsapp">
                      {role === "indicador" ? "Seu WhatsApp" : "WhatsApp"}
                    </label>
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

                {role === "indicador" ? (
                  <>
                    <div className="form-section-label">Dados do indicado (prestador)</div>
                    <div className="field-row">
                      <div className="field">
                        <label htmlFor="indicado-nome">Nome do indicado</label>
                        <input
                          id="indicado-nome"
                          type="text"
                          placeholder="Nome de quem você indica"
                          value={indicadoNome}
                          onChange={(e) => setIndicadoNome(e.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="indicado-whatsapp">WhatsApp do indicado</label>
                        <input
                          id="indicado-whatsapp"
                          type="tel"
                          placeholder="(45) 9 9999-9999"
                          value={indicadoWhatsapp}
                          onChange={(e) => setIndicadoWhatsapp(maskWhatsapp(e.target.value))}
                        />
                      </div>
                    </div>
                  </>
                ) : null}

                {role === "prestador" ? (
                  <div className="field">
                    <label id="categorias-label">
                      Categorias que você presta
                      <span className="field-hint">
                        {" "}
                        · até {MAX_PRESTADOR_CATEGORIES} ({categorias.length}/
                        {MAX_PRESTADOR_CATEGORIES})
                      </span>
                    </label>
                    <div className="cat-picks" role="group" aria-labelledby="categorias-label">
                      {PRESTADOR_CATEGORIES.map((name) => {
                        const selected = categorias.includes(name)
                        const full = !selected && categorias.length >= MAX_PRESTADOR_CATEGORIES
                        return (
                          <button
                            key={name}
                            type="button"
                            className={`cat-pick${selected ? " active" : ""}`}
                            aria-pressed={selected}
                            disabled={full}
                            onClick={() => toggleCategoria(name)}
                          >
                            {name}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ) : null}

                <button type="submit" className="btn btn-primary submit-btn" disabled={busy}>
                  {busy
                    ? "Enviando..."
                    : role === "indicador"
                      ? "Enviar indicação"
                      : "Quero entrar na lista"}
                </button>
                <div className="form-note">
                  Ao enviar, você concorda em ser contatado pelo Resolveaí sobre o lançamento em Foz
                  do Iguaçu.
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
