# Estudo de produto — resolveai-app

Documento de Fase 0. Define identidade, reaproveitamento técnico a partir do Registraaê (`photo-events-platform`), domínio de negócio, modelo financeiro, ERD e roadmap.

**Regra:** o Registraaê continua produto separado. Este repositório é o produto **resolveai-app**.

---

## 1. Identidade

| Campo | Valor |
|-------|--------|
| Produto / repositório | **resolveai-app** |
| Negócio | Marketplace de manutenção, construção e instalação (“marido de aluguel”) |
| Cidade piloto | Foz do Iguaçu (expansão posterior via cidades ativas) |
| Superfícies | App mobile + sistema gerenciador web |
| Pagamento | Contratante paga na plataforma |
| Split por serviço pago | **10% plataforma + 10% indicador + 80% prestador** |
| Fonte técnica (doação) | `photo-events-platform` / Registraaê — infra e padrões, não a marca |

Domínio público (URL, e-mail, CDN) a definir na abertura de produção.

---

## 2. Posicionamento

resolveai-app **não** é feature nem white-label do Registraaê.

É produto e repositório novos, com:

- marca e package próprios;
- domínio de negócio de serviços locais;
- refatoração profunda do que for herdado (roles, models, checkout, wallets, UI);
- remoção total do domínio de fotos/eventos.

O que se herda é o **esqueleto de plataforma**: auth, pagamentos MP/Stripe, Docker, admin shell, UI kit, padrões de wallet/saque.

---

## 3. Premissas de negócio

1. **Cadastro por indicação (código):** obrigatório para **prestador**. Código pode ser de outro **PRESTADOR** ou de um **GERENTE**. Contratante cadastra-se livremente (sem código).
2. **Indicador ≠ só gerente:** quem tem `ReferralCode` (PRESTADOR ou GERENTE) “possui” os prestadores indicados e recebe **10% vitalício** sobre cada serviço **pago** desses prestadores.
3. **GERENTE = elevação de privilégio:** além de indicar (e poder prestar), tem acesso exclusivo ao painel web `/gerente` (C1–C4). Não é um papel “só indica”.
4. Split fixo: `V` pago pelo contratante → 10% plataforma + 10% indicador + 80% prestador.
5. Prestador sem indicador: **não permitido** no MVP (cadastro bloqueado sem código válido). Gerente criado pelo admin pode prestar sem `referred_by` (os 10% de indicação dessa OS ficam com a plataforma).
6. Multi-cidade: modelo `City` com flag `active`; seed inicial só Foz do Iguaçu.
7. Mobile: Expo / React Native, mesma API do web. CONTRATANTE e quem presta (PRESTADOR/GERENTE) usam o app; web = GERENTE + ADMIN.

---

## 4. O que o Registraaê doa (inventário técnico)

### Stack herdável

| Camada | Tecnologia | Uso em resolveai-app |
|--------|------------|----------------------|
| Web | Next.js 16, React 19, Tailwind 4, pnpm workspaces | Painel / gestão web |
| API | FastAPI, SQLAlchemy 2, Alembic, PostgreSQL | API única web + mobile |
| Filas | Redis + Celery | Jobs leves (e-mail, mídia de anexos) |
| Auth | JWT + refresh, bcrypt, Google OAuth, block/soft-delete | Contas e papéis novos |
| Pagamentos | Mercado Pago (PIX/cartão), Stripe, routing admin, webhooks | Cobrança do serviço |
| Comissão base | `PLATFORM_FEE_PERCENT` (~10%) + wallet + saque PIX | Estender para split 10/10/80 |
| Storage | Cloudflare R2 / S3 | Anexos do serviço (fotos antes/depois) |
| E-mail | SendGrid | Boas-vindas, pagamento, saque |
| Deploy | Docker Compose, Nginx, Vercel (front) + VPS (API) | Mesmo padrão, novos hosts |

### Ausências no Registraaê (construir no resolveai-app)

- App mobile nativo
- Cidade estruturada (hoje só `location` texto livre)
- Sistema de referral / afiliado
- Booking / solicitação de serviço (hoje só compra de fotos)
- Papel GERENTE e comissão de indicação

---

## 5. Herdamos / descartamos / reescrevemos

### Herdar quase direto (copiar e rebrand)

- Auth JWT/OAuth, middleware de roles, soft delete / block
- Integração MP + Stripe + webhooks + payment routing
- Shell admin de gateways e finance
- Storage factory R2/S3
- SendGrid (templates novos)
- Docker Compose, Nginx, rate limit, headers de segurança
- UI kit (`components/ui/*`), RHF + Zod

### Descartar (não portar)

- Event, Album, Photo, pastas/subálbuns
- Watermark, thumbnail de foto de evento, face recognition / dlib
- Gemini BYOK, Hugging Face no upload
- Enrollment / invitation de fotógrafo em evento/álbum
- Carrinho de fotos, desconto progressivo por quantidade
- Planos FREE/PRO/IA ligados a upload
- Copy, domínios e assets Registraaê (`registraae.com`, CDN antigo)

### Reescrever semanticamente

| Registraaê | resolveai-app |
|------------|---------------|
| `PHOTOGRAPHER` | `PRESTADOR` |
| `CLIENT` | `CONTRATANTE` |
| — | `GERENTE` (novo) |
| `ADMIN` | `ADMIN` |
| `Order` (fotos) | `ServiceOrder` |
| Checkout session de álbum | Checkout de serviço |
| Wallet por álbum | Wallet por usuário (prestador e gerente) |
| `platform_fee` (só plataforma) | `split_service_gross` (10/10/80) |
| Convite collab por token | `ReferralCode` permanente + `referred_by_user_id` |
| `location` string | `City` (FK) |

### Criar do zero

- Catálogo `ServiceCategory` e matching por cidade
- Fluxo solicitação → orçamento/aceite → execução → pagamento
- Painel do gerente (indicados, comissões)
- App mobile Expo
- (fase posterior) chat, avaliação, disputa, agenda

---

## 6. Papéis

Um usuário tem **um `role` principal**. Capacidades acumuláveis são derivadas do role (não multi-role real no MVP).

| Role | Solicitar / pagar | Atender (matching, 80%) | Código + 10% indicação | Superfície |
|------|-------------------|-------------------------|------------------------|------------|
| **CONTRATANTE** | sim (mobile A) | não | não | só mobile A |
| **PRESTADOR** | não | sim (mobile B) | sim | mobile B (+ convite) |
| **GERENTE** | não | sim (mobile B) | sim | **web `/gerente`** + mobile B |
| **ADMIN** | ops | ops | ops | web `/admin` |

**Glossário:** *indicador* = dono do `ReferralCode` / destino de `referred_by_user_id` (PRESTADOR ou GERENTE). *GERENTE* = elevação que libera o painel gerencial web; não é sinônimo exclusivo de indicador.

### Regras de ouro

1. **Atuação híbrida:** PRESTADOR e GERENTE indicam e podem atender (cidade + categorias). Nos jobs que realizam, recebem 80%; nos da rede, 10%.
2. **Promoção não destrói:** `PRESTADOR → GERENTE` (ou `CONTRATANTE → GERENTE`) preserva `city_id`, categorias, wallet e rede; só eleva acesso ao `/gerente`.
3. **Split segue `referred_by_user_id`:** 10% de indicação na wallet do indicador. Comissão é sobre o prestador indicado, nunca sobre o contratante. Autoinicação bloqueada.

Web = painéis **GERENTE** + **ADMIN**. Detalhe: [PAINEIS_ROADMAP.md](./PAINEIS_ROADMAP.md).

---

## 7. Modelo financeiro (10 / 10 / 80)

Valor bruto pago pelo contratante = `V`.

| Destino | % | Fórmula | Destino operacional |
|---------|---|---------|---------------------|
| Plataforma | 10% | `V × 0.10` | Retido contabilmente |
| Indicador (`referred_by` do prestador) | 10% | `V × 0.10` | Crédito na wallet do indicador (PRESTADOR ou GERENTE) |
| Prestador | 80% | `V × 0.80` | Crédito na wallet de quem atendeu |

### Fluxo

```mermaid
sequenceDiagram
  participant Ind as Indicador_P_ou_G
  participant P as Prestador
  participant C as Contratante
  participant Plat as resolveai-app
  participant PSP as MP_ou_Stripe

  Ind->>P: Código de indicação
  P->>Plat: Cadastro com código
  Plat->>Plat: referred_by = Ind imutável
  C->>Plat: Solicita serviço em Foz
  P->>Plat: Aceita ou orça
  C->>Plat: Confirma e paga V
  Plat->>PSP: Cobrança integral V
  PSP->>Plat: Webhook PAID
  Plat->>Plat: Split 10 Plat / 10 Ind / 80 P
  Plat->>P: Crédito wallet 80%
  Plat->>Ind: Crédito wallet 10%
```

### Decisões de implementação (MVP)

- **Split contabilístico** (como no Registraaê): cliente paga `V` no PSP; a plataforma faz o ledger e saques PIX manuais/aprovados pelo admin. Sem Stripe Connect / split automático no PSP no MVP.
- Liberação de saque após status concluído (e janela simples anti-chargeback, se desejado).
- Constantes de config: `PLATFORM_FEE_PERCENT=10`, `REFERRAL_FEE_PERCENT=10`.

### Pseudocódigo

```python
def split_service_gross(gross: Decimal, platform_pct: Decimal, referral_pct: Decimal) -> SplitResult:
    platform = quantize(gross * platform_pct / 100)
    referral = quantize(gross * referral_pct / 100)
    provider = quantize(gross - platform - referral)  # garante soma = gross
    return SplitResult(platform=platform, referral=referral, provider=provider)
```

---

## 8. Cadastro por indicação

1. **PRESTADOR** e **GERENTE** possuem `ReferralCode` (estável, único, case-insensitive), gerado no cadastro / criação / promoção.
2. Cadastro de **PRESTADOR** exige código válido e ativo de outro indicador (PRESTADOR ou GERENTE); gera também o próprio código.
3. Persistência: `users.referred_by_user_id` → indicador; **imutável** após criação. Autoinicação (próprio código) é rejeitada.
4. Todo `ServiceOrder` PAID do prestador gera crédito de indicação para esse `referred_by` (se existir).
5. Admin cria gerentes, promove CONTRATANTE ou PRESTADOR a GERENTE (preservando capacidades de prestar) e pode regenerar códigos; não transferir histórico de indicação no MVP.

Contrato de produto: a comissão de 10% é sobre o **prestador indicado**, não sobre o contratante.

---

## 9. Domínio e ERD textual

### Entidades principais

```
City
  id, slug, name, active, created_at
  seed: foz-do-iguacu / Foz do Iguaçu / active=true

ServiceCategory
  id, slug, name, description, active
  ex.: hidraulica, eletrica, pintura, pedreiro, montagem, climatizacao, ...

User
  id, email, password_hash, role, ...
  city_id? (prestador atua em cidade; pode evoluir N:N)
  referred_by_user_id? (obrigatório se PRESTADOR)
  pix_key?, soft_delete, is_blocked

ReferralCode
  id, user_id (PRESTADOR ou GERENTE), code unique, active, created_at

ServiceRequest
  id, contratante_id, city_id, category_id
  address_text, description, status
  status: OPEN | QUOTED | ACCEPTED | IN_PROGRESS | AWAITING_PAYMENT | PAID | DONE | CANCELED

ServiceQuote
  id, request_id, prestador_id, amount, message, status
  status: PENDING | ACCEPTED | REJECTED | EXPIRED

ServiceOrder
  id, request_id, quote_id?, contratante_id, prestador_id
  referred_by_user_id (snapshot do indicador no momento do pagamento)
  gross_amount, platform_fee, referral_fee, provider_net
  payment_status: PENDING | PAID | CANCELED | REFUNDED
  psp_provider, psp_payment_id, ...

Wallet
  id, user_id unique, balance_available, balance_pending

WalletTransaction
  id, wallet_id, service_order_id?, type CREDIT|DEBIT
  amount, reason (PROVIDER_EARNING | REFERRAL_COMMISSION | WITHDRAWAL | ADJUSTMENT)

WithdrawalRequest
  id, user_id, amount, pix_key, status PENDING|PAID|REJECTED
```

### Relacionamentos críticos

- Prestador → `referred_by` → Gerente (1 indicador).
- ServiceRequest → City + Category + Contratante.
- ServiceOrder congela `referred_by_user_id` e os três valores do split (auditoria).
- Wallet 1:1 com User (prestador e gerente).

---

## 10. Fluxo operacional MVP (web)

1. Contratante escolhe cidade (Foz) + categoria + descreve o serviço (+ anexos opcionais).
2. Prestadores ativos na cidade veem a demanda.
3. Prestador aceita valor fechado ou envia orçamento.
4. Contratante confirma → checkout (PIX/cartão) → `ServiceOrder` PAID → ledger.
5. Prestador executa → marca concluído → elegível a saque (regra admin).
6. Gerente vê comissões e saldo; solicita saque PIX.

---

## 11. Superfícies de produto

| Superfície | Origem | Escopo MVP |
|------------|--------|------------|
| **Web gestão** | Fork seletivo Next.js | Admin, gerente, prestador, contratante |
| **API** | Fork seletivo FastAPI | Contratos REST estáveis para web e mobile |
| **App mobile** | Expo (novo) | Contratante + prestador (pedidos, status, pagamento) |

API-first desde o skeleton evita retrabalho quando o app entrar.

---

## 12. Mapeamento de módulos (fonte → destino)

Referência de caminhos no Registraaê (`photo-events-platform`).

| Área | Caminho fonte (exemplos) | Ação no resolveai-app |
|------|--------------------------|------------------------|
| Config / fee | `apps/backend/app/core/config.py`, `services/platform_fee.py` | Adaptar (+ referral %) |
| Auth / user | `models/user.py`, `api/auth*` | Adaptar roles + referred_by |
| Checkout | `api/checkout.py`, `services/*checkout*`, `api/webhooks.py` | Adaptar para ServiceOrder |
| Wallet / saque | `services/withdrawal_service.py`, `photographer_wallet_balance.py` | Reescrever por user |
| Admin finance | `api/admin_finance.py`, UI `/admin` | Adaptar abas |
| Payment routing | `payment_routing_service.py`, settings MP/Stripe | Manter padrão |
| Storage | `storage_service.py`, `storage_factory.py` | Manter; mídia de serviço |
| E-mail | `email_service.py` | Rebrand templates |
| Event/Album/Photo | `models/event*`, `album*`, `photo*`, workers face/watermark | **Remover** |
| Frontend UI kit | `apps/frontend/components/ui/*` | Manter |
| Frontend domínio foto | `app/album/*`, `evento/*`, cart fotos | **Remover / substituir** |
| Docs pagamentos | `docs/INTEGRACAO_PAGAMENTOS.md` | Copiar e adaptar nomes |

---

## 13. Checklist de rebrand (abrir o skeleton)

- [ ] `package.json` / workspace name → `resolveai-app`
- [ ] README, licença, descrição
- [ ] Variáveis de ambiente (sem `registraae`, sem CDN antigo)
- [ ] `FRONTEND_URL`, `SITE_URL`, `TRUSTED_HOSTS`, `CORS_ORIGINS`
- [ ] Templates SendGrid / assuntos de e-mail
- [ ] Títulos HTML, metadados, favicon, logos
- [ ] Strings de UI e empty states
- [ ] Nomes de buckets R2 / prefixos S3
- [ ] Remover menções Registraaê / foto / álbum / fotógrafo
- [ ] Seed: cidade Foz, categorias iniciais, admin, 1 gerente demo + código

---

## 14. Estratégia de cópia seletiva (Fase 1)

1. Neste repo `resolveai-app`, estruturar monorepo (`apps/frontend`, `apps/backend`, `apps/mobile` placeholder).
2. Copiar do Registraaê **apenas** módulos da seção “Herdar”.
3. Passagem **strip**: apagar models/APIs/páginas de foto-evento.
4. Rebrand completo (checklist §13).
5. Introduzir models de §9 + migrations Alembic.
6. Auth com roles novos + cadastro prestador com código.
7. Checkout + ledger 10/10/80 + saques.
8. Painéis mínimos web.
9. Só então Expo (Fase 4).

Não desenvolver em cima do repositório do Registraaê em produção.

---

## 15. Roadmap

| Fase | Entrega | Critério de pronto |
|------|---------|--------------------|
| **0a** | Repo `resolveai-app` criado | ✅ |
| **0b** | Este estudo (`docs/ESTUDO_PRODUTO.md`) | ✅ |
| **1** | Skeleton + strip + rebrand | ✅ |
| **2** | Domínio + pagamento + split | ✅ MVP (pay-manual + ledger 10/10/80); PIX PSP na evolução |
| **3** | Painéis web (MVP) | ✅ Shell admin/gerente; D1–D5 + C1–C4 + carteira; web só GERENTE/ADMIN |
| **3b** | Painéis v2 | Gaps de produto (§8 item 5) + fidelidade ao hi-fi C1–C4/D1–D5 — ver [PAINEIS_ROADMAP.md](./PAINEIS_ROADMAP.md) |
| **4** | Mobile Expo | Fluxos A/B no app (em paralelo à 3b) |
| **5** | Multi-cidade | Ativar segunda cidade sem redeploy de schema |

Critério visual da **3b:** telas C1–C4 e D1–D5 em [`docs/Design do projeto de matching híbrido/Resolveai App.dc.html`](./Design%20do%20projeto%20de%20matching%20híbrido/Resolveai%20App.dc.html) são aceitação de UI (não só referência opcional).

---

## 16. Riscos e decisões travadas no MVP

| Tema | Decisão |
|------|--------|
| Split no PSP | Não; ledger interno + saque PIX |
| Prestador sem código | Bloqueado |
| Comissão sobre contratante | Não no MVP |
| Multi-tenant white-label | Não; uma plataforma, várias cidades |
| Mobile stack | Expo / React Native |
| Web vs mobile | Web = GERENTE/ADMIN; mobile A = CONTRATANTE; mobile B = PRESTADOR e GERENTE (quando prestam) |
| Nome | resolveai-app |

---

## 17. Próximo passo imediato

**Papéis acumuláveis (Opção A)** documentados e implementados: GERENTE = elevação com `/gerente`; PRESTADOR também indica; CONTRATANTE exclusivo. Próximo foco: consolidar **Fase 4** (mobile Expo — fluxos A/B, convite/rede no prestador) e **Fase 5** (multi-cidade).

---

*Documento gerado na abertura do projeto resolveai-app. Fonte de análise: photo-events-platform (Registraaê). Atualizado com status pós-Fase 3b.*
