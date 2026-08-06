# Telas e fluxos — matriz 47 ↔ código

Aceite visual: [`MVP design completo e fluxos fechados/Resolveai App.dc.html`](./MVP%20design%20completo%20e%20fluxos%20fechados/Resolveai%20App.dc.html).

Regras de negócio: [`PRODUTO.md`](./PRODUTO.md). Roadmap: [`ROADMAP_PRODUTO_FINAL.md`](./ROADMAP_PRODUTO_FINAL.md).

| Status | Significado |
|--------|-------------|
| ✅ | Entregue e usável |
| ⚠️ | Existe, incompleto vs design |
| ❌ | Ausente |

---

## A · CONTRATANTE (mobile) — 16 telas

| ID | Design | Rota atual | Status | Gap |
|----|--------|------------|--------|-----|
| A1 | Entrada | `/` | ✅ | — |
| A2 | Home · categorias | `/(contratante)` | ✅ | — |
| A3 | Descrever o serviço | `/(contratante)/descrever` | ✅ | Fotos via upload; endereços salvos |
| A4 | Publicado · aguardando | `/(contratante)/pedido/[id]` | ✅ | — |
| A5 | Orçamentos recebidos | `…/orcamentos` | ✅ | Chat local |
| A6 | Perfil do prestador | `/(contratante)/prestador/[id]` | ✅ | — |
| A7 | Checkout PIX / cartão | `/(contratante)/checkout/[orderId]` | ⚠️ | Cartão UI “em breve”; PIX ok |
| A8 | Serviço em andamento | `…/andamento` | ✅ | — |
| A9 | Recibo · split | `…/recibo` | ✅ | Split manager/referrer |
| A10 | Chat com o prestador | `…/chat` | ⚠️ | UI local (AsyncStorage); sync real = Fase 4c |
| A11 | Meus pedidos · histórico | `/(contratante)/pedidos` | ✅ | Filtros Todos / Em andamento / Concluídos |
| A12 | Deu problema · escrow retido | `…/chamado` | ✅ | Abre `ServiceDispute`; trava release |
| A13 | Conta do contratante | `/(contratante)/conta` | ✅ | Endereços + PIX salvos; sem crédito R$ 30 |
| A14 | Entrar ou criar conta | `/login`, `/cadastro` | ✅ | E-mail/senha (não SMS) |
| A15 | Código de verificação | `/recuperar-senha` | ⚠️ | Mapeado a recuperação por e-mail, não OTP SMS |
| A16 | Completar cadastro | `/cadastro`, `/nova-senha` | ⚠️ | Parcial; sem fluxo SMS |

---

## B · PRESTADOR (mobile) — 13 telas

| ID | Design | Rota atual | Status | Gap |
|----|--------|------------|--------|-----|
| B1 | Código de indicação | `/prestador-codigo` | ✅ | Copy: gerente **ou** prestador |
| B2 | Código inválido | `/prestador-codigo` | ✅ | — |
| B3 | Demandas na cidade | `/(prestador)` | ✅ | — |
| B4 | Enviar orçamento · split | `/(prestador)/orcar/[id]` | ⚠️ | Preview ainda 10/10/80 simples; chat stub |
| B5 | Job em execução | `/(prestador)/job/[id]` | ✅ | Fotos antes/depois |
| B6 | Carteira · saque PIX | `/(prestador)/carteira` | ✅ | — |
| B7 | Documentos · 2/4 | `/onboarding/documentos` | ⚠️ | Flags + CPF; upload de arquivo real pendente |
| B8 | Categorias e área · 3/4 | `/onboarding/categorias` | ✅ | Slider + Google Maps (GPS) + raio |
| B9 | Chave PIX · 4/4 | `/onboarding/pix` | ✅ | PIX + `POST /me/verification` |
| B10 | Em análise · acesso limitado | `/onboarding/analise` | ✅ | Status API; gate orçar |
| B11 | Meus jobs · agenda | `/(prestador)/jobs` | ✅ | Abas Agendados / Orçados / Concluídos |
| B12 | Chat · a caminho | `…/job/[id]/chat` | ⚠️ | UI local + chips; sync real = Fase 4c |
| B13 | Meu perfil · visão cliente | `/(prestador)/conta` | ⚠️ | Stats + onboarding; falta editar bio/fotos |

---

## C · GERENTE (web) — 9 telas

| ID | Design | Rota atual | Status | Gap |
|----|--------|------------|--------|-----|
| C1 | Visão geral | `/gerente` | ✅ | — |
| C2 | Meus indicados | `/gerente/indicados` | ✅ | — |
| C3 | Comissões · extrato | `/gerente/comissoes` | ✅ | Fatia real (10% ou 5%) |
| C4 | Convidar prestador | `/gerente/convidar` | ✅ | No nav |
| C5 | Carteira e saque | `/gerente/carteira` | ✅ | — |
| C6 | Detalhe do indicado | `/gerente/indicados/[id]` | ✅ | KYC/chamado stub até 4b/4d |
| C7 | Entrar no painel | `/login` | ✅ | Auth web compartilhado |
| C8 | Recuperar senha | `/recuperar-senha` | ✅ | — |
| C9 | Criar nova senha | `/redefinir-senha`, `/nova-senha` | ✅ | — |

---

## D · ADMIN (web) — 9 telas

| ID | Design | Rota atual | Status | Gap |
|----|--------|------------|--------|-----|
| D1 | Dashboard operacional | `/admin` | ✅ | — |
| D2 | Saques · aprovação | `/admin/saques` | ✅ | — |
| D3 | Cidades · expansão | `/admin/cidades` | ✅ | 2ª praça = Fase 5 |
| D4 | Categorias de serviço | `/admin/categorias` | ✅ | — |
| D5 | Gateways · roteamento | `/admin/gateways` | ✅ | — |
| D6 | Fila de verificação | `/admin/verificacao` | ✅ | Aprovar / pedir novo doc; gate quote |
| D7 | Chamados (disputas) | `/admin/chamados` | ✅ | Fila de problemas do cliente; valor retido; liberar / dividir / reembolsar |
| D8 | Pedido · ledger e timeline | `/admin/pedidos`, `/admin/pedidos/[id]` | ✅ | Badge “CHAMADO ABERTO” + link para D7 |
| D9 | Gerentes e códigos | `/admin/usuarios` (+ cidade↔gerente em `/admin/cidades`) | ✅ | Sem rota `/admin/gerentes` no nav |

**Glossário admin:** Pedido = `ServiceOrder` pago · Chamado = `ServiceDispute` (problema) · Demanda/solicitação = `ServiceRequest` (matching no app; **não** é item do nav hi-fi). `/admin/demandas` é rota legada explicativa — **não** misturar com Chamados.

---

## Fluxos fechados (critérios de aceite)

### Fluxo feliz contratante

`A1 → A2 → A3 → A4 → A5 → A6 → A7 → A8 → A9`

Pagamento na plataforma; valor retido até confirmação; recibo com split (10 / 10ou5+5 / 80).

### Onboarding prestador

`B1 → B7 → B8 → B9 → B10` → aprovação em **D6** → orçar em B3/B4.

Hoje: cadastro envia KYC (`PENDING`); admin aprova em `/admin/verificacao`; `create_quote` exige `APPROVED`.

### Escrow / disputa

`A12` abre chamado → repasse travado → **D7** (liberar / dividir / reembolsar) → **D8** timeline.

### Auth

- Mobile: A14–A16 → `/login`, `/cadastro`, `/recuperar-senha`, `/nova-senha` (e-mail).
- Web: C7–C9 → mesmas rotas de auth do frontend.

### Indicação e comissão

- Cadastro com código de gerente → gerente da cidade **10%** em serviços desse prestador.
- Cadastro com código de prestador → indicador **5%** + gerente da cidade **5%**.
- Todo usuário da cidade ligado ao gerente da praça (ver `PRODUTO.md`).
