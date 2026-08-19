# Roadmap dos painéis (Admin / Gerente) — ARQUIVADO

> **Fase 3b concluída e arquivada.**  
> Fonte de verdade: [`PRODUTO.md`](./PRODUTO.md) · Roadmap ativo: [`ROADMAP_PRODUTO_FINAL.md`](./ROADMAP_PRODUTO_FINAL.md) · Telas: [`TELAS_E_FLUXOS.md`](./TELAS_E_FLUXOS.md).  
> **Aceite visual atual:** hi-fi **47** telas em [`MVP design completo e fluxos fechados/`](./MVP%20design%20completo%20e%20fluxos%20fechados/).  
> O design de 24 telas (C1–C4 / D1–D5) em [`Design do projeto de matching híbrido/`](./Design%20do%20projeto%20de%20matching%20híbrido/) é **histórico (superseded)**.  
> Gaps C5–C9 / D6–D9 e ledger 5/5 → fases **4a–4e** no roadmap do produto final.

Plano e checklist da **Fase 3b · Painéis v2** (histórico). Complementava o [estudo de produto](./ESTUDO_PRODUTO.md).

## Fontes (à época da 3b)

| Fonte | Papel |
|-------|--------|
| [`ESTUDO_PRODUTO.md`](./ESTUDO_PRODUTO.md) | Requisitos de produto (ex.: admin cria gerentes §8) |
| Design 24 telas (matching híbrido) | Aceitação visual C1–C4 / D1–D5 — **agora superseded** |

Web = só **GERENTE** e **ADMIN**. CONTRATANTE → app mobile A. PRESTADOR e GERENTE (quando prestam) → app mobile B.

---

## Estado ao fechar a 3b

### Admin (`/admin`)

| Rota | Mock | Status |
|------|------|--------|
| `/admin` | D1 | KPIs, funil, ledger 10/10/80, pills gateway |
| `/admin/pedidos` | — | Pedidos pagos + split |
| `/admin/usuarios` | — | Lista, filtro, criar/promover gerente, categorias, regenerar código, bloquear |
| `/admin/saques` | D2 | Filtro status, ref, notas, aprovar/recusar |
| `/admin/cidades` | D3 | Criar, toggle, stats + GMV do mês |
| `/admin/categorias` | D4 | Cards, editar, #prestadores, toggle |
| `/admin/gateways` | D5 | Routing, credenciais, status + log de webhooks |

### Gerente (`/gerente`)

| Rota | Mock | Status |
|------|------|--------|
| `/gerente` | C1 | KPIs mês, série 6m, top indicados |
| `/gerente/indicados` | C2 | Status, jobs, comissão |
| `/gerente/comissoes` | C3 | Resumo + extrato |
| `/gerente/convidar` | C4 | Código + WhatsApp + copiar link |
| `/gerente/carteira` | C5 | Saldo, PIX, saque |

Shell compartilhado: [`apps/frontend/components/panel-shell.tsx`](../apps/frontend/components/panel-shell.tsx).

---

## Fase 3b — etapas (todas feitas)

### 3b.1 — Produto explícito (§8)

- [x] **Criar gerente** no admin (e-mail + senha ou promover usuário existente para `GERENTE`).
- [x] **Regenerar código** de indicação.
- [x] Expor ação na UI `/admin/usuarios`.

### 3b.2 — Métricas honestas

- [x] **Filtro temporal** em `finance_summary` / dashboard.
- [x] **GMV do mês** por cidade em `/admin/cidades`.

### 3b.3 — Gerente = mock C1–C3

- [x] Migrar telas gerente para `PanelSurface` / tokens do shell admin.
- [x] C1 / C2 / C3 alinhados ao mock da época.
- [x] Sidebar **“Copiar link”**.

### 3b.4 — Polish admin D2 / D4 / D5

- [x] Saques (D2), Categorias (D4), Gateways (D5).

### Nice-to-haves pós-3b

- [x] Seletor de mês; CSV; vincular categorias; log de webhooks.

---

## Fora de escopo da 3b (hoje no roadmap 4a–5)

| Tema | Onde agora |
|------|------------|
| Multi-cidade real (2ª praça) | Fase **5** |
| Split automático no PSP / Connect | Decisão travada: ledger + saque manual |
| Chat, disputa, agenda, KYC, D6–D9, C6 | Fases **4b–4e** |
| Ledger gerente da cidade + 5/5 | Fase **4a** |

---

*Arquivo mantido só como histórico da Fase 3b. Não usar como backlog ativo.*
