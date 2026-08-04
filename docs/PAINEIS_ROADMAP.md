# Roadmap dos painéis (Admin / Gerente)

Plano e checklist da **Fase 3b · Painéis v2**. Complementa o [estudo de produto](./ESTUDO_PRODUTO.md).

## Fontes

| Fonte | Papel |
|-------|--------|
| [`ESTUDO_PRODUTO.md`](./ESTUDO_PRODUTO.md) | Requisitos de produto (ex.: admin cria gerentes §8) |
| [`Design …/Resolveai App.dc.html`](./Design%20do%20projeto%20de%20matching%20híbrido/Resolveai%20App.dc.html) | Aceitação visual C1–C4 / D1–D5 |

Web = só **GERENTE** e **ADMIN**. CONTRATANTE → app mobile A. PRESTADOR e GERENTE (quando prestam) → app mobile B. **GERENTE** = elevação com painel `/gerente` (C1–C4); PRESTADOR também indica pelo mobile (sem painel web de rede no MVP). Ver capacidades em [ESTUDO_PRODUTO.md §6](./ESTUDO_PRODUTO.md).

---

## Estado atual (Fase 3 MVP)

### Admin (`/admin`)

| Rota | Mock | Status |
|------|------|--------|
| `/admin` | D1 | KPIs, funil, ledger 10/10/80, pills gateway |
| `/admin/pedidos` | — | Pedidos pagos + split |
| `/admin/usuarios` | — | Lista, filtro, criar/promover gerente (também a partir de PRESTADOR), categorias, regenerar código, bloquear |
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
| `/gerente/carteira` | — | Saldo, PIX, saque |

Shell compartilhado: [`apps/frontend/components/panel-shell.tsx`](../apps/frontend/components/panel-shell.tsx).

---

## Fase 3b — etapas e tasks

### 3b.1 — Produto explícito (§8)

- [x] **Criar gerente** no admin (e-mail + senha ou promover usuário existente para `GERENTE`).
  - Pronto: usuário `GERENTE` ativo e com `ReferralCode` gerado.
- [x] **Regenerar código** de indicação (admin ou gerente, conforme regra escolhida na UI).
  - Pronto: código antigo invalida; histórico de indicação não migra.
- [x] Expor ação na UI `/admin/usuarios` (e API se faltar endpoint de promote/create).

### 3b.2 — Métricas honestas

- [x] **Filtro temporal** em `finance_summary` / dashboard: labels “do mês” = mês calendário corrente (timezone BR).
  - Pronto: GMV, funil e ledger do dashboard batem com o mês selecionado (default = mês atual).
- [x] **GMV do mês** por cidade em `/admin/cidades` (mock D3), não lifetime.
  - Pronto: coluna/card “GMV mês” usa o mesmo recorte temporal.

### 3b.3 — Gerente = mock C1–C3

- [x] Migrar telas gerente de `resolve-card` para `PanelSurface` / tokens do shell admin.
- [x] **C1:** série/gráfico de comissão no tempo; ativos vs indicados (conforme mock).
  - Pronto: home `/gerente` alinhada visualmente a C1 com dados reais ou empty states claros.
- [x] **C2:** colunas/status do mock (não só e-mail).
  - Pronto: lista de indicados com campos do design ou N/A explícito se dado não existir.
- [x] **C3:** resumo (bruto / % / creditado) + extrato com status por linha.
- [x] Sidebar **“Copiar link”** copia o link de convite (não só navega para `/convidar`).

### 3b.4 — Polish admin D2 / D4 / D5

- [x] **Saques (D2):** filtro PENDING/histórico; coluna ref; `admin_notes` na recusa/aprovação.
  - Pronto: API `status`/`skip`/`limit` usadas na UI.
- [x] **Categorias (D4):** editar nome/descrição; cards mais próximos do mock (contagens se disponíveis).
- [x] **Gateways (D5):** status online/off consistente; painel mínimo de health/webhooks se houver dados; senão empty state honesto.

---

## Nice-to-haves pós-3b (feitos)

- [x] **Seletor de mês** no dashboard e GMV de cidades (`year`/`month`).
- [x] **Export CSV** client-side em pedidos, saques e usuários.
- [x] **Admin vincula prestador ↔ categorias** (`GET/PUT /api/admin/users/{id}/categories`).
- [x] **Log de webhooks PSP** (`webhook_events` + `GET /api/admin/webhooks` no painel Gateways).

---

## Fora de escopo da 3b

| Tema | Onde |
|------|------|
| Multi-cidade real (2ª praça operacional) | Fase **5** |
| Split automático no PSP / Connect | Decisão travada: ledger + saque manual |
| Chat, avaliação, disputa, agenda | Fase posterior (estudo §5) |

---

## Ordem sugerida de execução

1. **3b.1** (requisito explícito do estudo) — feito
2. **3b.2** (métricas “do mês”) — feito
3. **3b.3** (gerente C1–C3) — feito
4. **3b.4** (polish admin) — feito
5. Nice-to-haves pós-3b (mês / CSV / categorias admin / webhooks) — feito

Atualizar checkboxes neste arquivo conforme as tasks forem concluídas.
