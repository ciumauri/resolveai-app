# Estudo de produto — resolveai-app

> **Histórico Fase 0.** A fonte de verdade atual é [`PRODUTO.md`](./PRODUTO.md).  
> Matriz de telas: [`TELAS_E_FLUXOS.md`](./TELAS_E_FLUXOS.md) · Roadmap: [`ROADMAP_PRODUTO_FINAL.md`](./ROADMAP_PRODUTO_FINAL.md).  
> Regras atualizadas: gerente da cidade obrigatório; fatia de indicação **10% gerente** ou **5%+5% prestador+gerente**; aceite visual = hi-fi **47** telas.

Documento de Fase 0. Define identidade, reaproveitamento técnico a partir do Registraaê (`photo-events-platform`), domínio de negócio, modelo financeiro, ERD e roadmap inicial.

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

> **Atualizado:** regras vigentes em [`PRODUTO.md`](./PRODUTO.md) (gerente da cidade obrigatório; split de indicação 10% ou 5%+5%).

1. **Cadastro por indicação (código):** obrigatório para **prestador**. Código pode ser de outro **PRESTADOR** ou de um **GERENTE**. Contratante cadastra-se livremente (sem código), mas fica ligado ao **gerente da cidade**.
2. **Fatia de indicação = 10% do bruto:** se o gerente indicou → gerente **10%**; se um prestador indicou → indicador **5%** + gerente da cidade **5%**. Plataforma 10% + executor 80%.
3. **GERENTE = operador da praça:** um por cidade; painel web `/gerente`; pode prestar no app B.
4. Prestador sem indicador: **não permitido** (código válido obrigatório). Gerente criado pelo admin presta sem `referred_by` de prestador; a fatia de indicação vai integral ao gerente da cidade / plataforma conforme regra em PRODUTO.md.
5. Multi-cidade: modelo `City` com flag `active`; seed inicial só Foz do Iguaçu.
6. Mobile: Expo / React Native. CONTRATANTE e quem presta usam o app; web = GERENTE + ADMIN.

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
- Chat, disputa, agenda, KYC (produto final — ver [`ROADMAP_PRODUTO_FINAL.md`](./ROADMAP_PRODUTO_FINAL.md); avaliação já entregue)

---

## 6. Papéis

Um usuário tem **um `role` principal**. Capacidades acumuláveis são derivadas do role (não multi-role real no MVP).

| Role | Solicitar / pagar | Atender (matching, 80%) | Código de indicação | Superfície |
|------|-------------------|-------------------------|---------------------|------------|
| **CONTRATANTE** | sim (mobile A) | não | não | só mobile A |
| **PRESTADOR** | não | sim (mobile B) | sim (5% se indicar) | mobile B (+ convite) |
| **GERENTE** | não | sim (mobile B) | sim (10% direto ou 5% se prestador indicou) | **web `/gerente`** + mobile B |
| **ADMIN** | ops | ops | ops | web `/admin` |

**Glossário:** *gerente da cidade* = operador da praça (sempre 5% ou 10% na fatia). *Indicador prestador* = dono do código quando não é o gerente (recebe 5%). Regras completas em [`PRODUTO.md`](./PRODUTO.md).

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
2. Prestadores ativos na cidade veem a demanda (matching broadcast).
3. Prestador envia orçamento; contratante compara e aceita.
4. Checkout (PIX/cartão) → `ServiceOrder` PAID → valores em **pendente** (retido).
5. Prestador sinaliza execução; **cliente confirma conclusão** → libera ledger (80% + fatia de indicação 10% ou 5%+5%).
6. Gerente da cidade recebe sempre 5% ou 10%; solicita saque PIX (aprovação admin).

Regra completa de split: [`PRODUTO.md`](./PRODUTO.md).

---

## 11. Superfícies de produto

| Superfície | Origem | Escopo |
|------------|--------|--------|
| **Web gestão** | Fork seletivo Next.js | **Só GERENTE + ADMIN** |
| **API** | Fork seletivo FastAPI | Contratos REST estáveis para web e mobile |
| **App mobile** | Expo | CONTRATANTE (A) + PRESTADOR/GERENTE quando presta (B) |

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
| **2** | Domínio + pagamento + split | ✅ MVP (pay-manual + ledger); PIX PSP na evolução |
| **3** | Painéis web (MVP) | ✅ Shell admin/gerente; web só GERENTE/ADMIN |
| **3b** | Painéis v2 | ✅ — ver [PAINEIS_ROADMAP.md](./PAINEIS_ROADMAP.md) (arquivado) |
| **4a–4e** | Produto final 47 telas | Em curso — ver [`ROADMAP_PRODUTO_FINAL.md`](./ROADMAP_PRODUTO_FINAL.md) |
| **5** | Multi-cidade | 2ª praça operacional |

**Aceite visual atual:** hi-fi **47** telas em [`MVP design completo e fluxos fechados/`](./MVP%20design%20completo%20e%20fluxos%20fechados/). O design de 24 telas (matching híbrido) é histórico.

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
| Gerente da cidade | Todo usuário da praça ligado ao gerente; comissão 10% ou 5% sempre (ver PRODUTO.md) |
| Indicação prestador | Permitida; fatia 5% + 5% gerente — nunca 30% (ver PRODUTO.md) |

---

## 17. Próximo passo imediato

Fonte de verdade e backlog: [`PRODUTO.md`](./PRODUTO.md) + [`ROADMAP_PRODUTO_FINAL.md`](./ROADMAP_PRODUTO_FINAL.md). **Fase atual: 4a** (ledger cidade/5/5 + gaps do fluxo feliz).

---

*Documento gerado na abertura do projeto resolveai-app. Fonte de análise: photo-events-platform (Registraaê). Arquivado como histórico Fase 0; regras vigentes em PRODUTO.md.*
