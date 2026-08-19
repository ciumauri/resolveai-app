# Resolveaí — produto (fonte de verdade)

Documento canônico do produto. Substitui o estudo de Fase 0 para decisões atuais de negócio, superfícies e aceite visual.

| Campo | Valor |
|-------|--------|
| Produto / repositório | **resolveai-app** |
| Negócio | Marketplace de manutenção, construção, instalação e **limpeza (diaristas)** |
| Cidade piloto | Foz do Iguaçu |
| Fase atual | **4e fechada** (PIX-first; 2ª cidade = Fase 5) |
| Aceite visual | [Hi-fi 47 telas](./MVP%20design%20completo%20e%20fluxos%20fechados/Resolveai%20App.dc.html) |

O design de **24 telas** em [`Design do projeto de matching híbrido/`](./Design%20do%20projeto%20de%20matching%20híbrido/) é **histórico (superseded)** — não usar como aceite.

---

## Índice

| Doc | Papel |
|-----|--------|
| **Este arquivo** | Regras de negócio e decisões travadas |
| [`TELAS_E_FLUXOS.md`](./TELAS_E_FLUXOS.md) | Matriz das 47 telas ↔ código ↔ status |
| [`ROADMAP_PRODUTO_FINAL.md`](./ROADMAP_PRODUTO_FINAL.md) | Checklist por fase (4a–4e, 5) |
| [`ESTUDO_PRODUTO.md`](./ESTUDO_PRODUTO.md) | Histórico Fase 0 (origem Registraaê) |
| [`PAINEIS_ROADMAP.md`](./PAINEIS_ROADMAP.md) | Arquivo Fase 3b (concluída) |

---

## Superfícies

| Papel | Superfície |
|-------|------------|
| **CONTRATANTE** | App mobile A (Expo) |
| **PRESTADOR** | App mobile B (Expo); pode indicar com código |
| **GERENTE** | Web `/gerente` **exclusivo** + app B quando presta; **um gerente por cidade** |
| **ADMIN** | Web `/admin` **exclusivo** (inclui Verificação/Chamados no hi-fi) |

Web consumidor legado (`/solicitar`, etc.) não é superfície oficial.

---

## Catálogo de serviços

Categorias ativas vêm da API (`/api/categories`; admin edita em D4). Seed inicial:

| Slug | Nome | Escopo |
|------|------|--------|
| `hidraulica` | Hidráulica | Encanamento, vazamentos, torneiras |
| `eletrica` | Elétrica | Instalações e reparos elétricos |
| `pintura` | Pintura | Pintura residencial e comercial |
| `pedreiro` | Pedreiro | Alvenaria e reformas |
| `montagem` | Montagem | Montagem de móveis e equipamentos |
| `climatizacao` | Climatização | Ar-condicionado e ventilação |
| `limpeza` | Diarista / limpeza | Faxina residencial e comercial, diarista |

Diarista entra no matching como qualquer outra categoria: o prestador marca **Diarista / limpeza** no onboarding (B8); o cliente pede pela A2. A landing já listava a categoria; o catálogo da API passou a incluí-la no seed (`018_limpeza_diarista`).

---

## Gerente da cidade (obrigatório)

1. Cada cidade ativa tem **um gerente responsável**.
2. Todo usuário da cidade (contratante e prestador) fica **ligado a esse gerente** no cadastro.
3. O gerente é o operador local da praça (rede, indicação, comissão, suporte operacional via painel).

---

## Split financeiro

Sobre o bruto `V` pago pelo contratante:

| Destino | % |
|---------|---|
| Plataforma | **10%** |
| Fatia de indicação | **10%** |
| Prestador executor | **80%** |

A fatia de indicação **nunca** vira 20% extras (não existe cenário de 30% de comissão).

### Distribuição da fatia de 10%

| Quem indicou o prestador executor | Gerente da cidade | Prestador indicador |
|-----------------------------------|-------------------|---------------------|
| Código do **gerente** | **10%** | — |
| Código de um **prestador** | **5%** | **5%** |

Consequência: em todo serviço pago da praça, o gerente da cidade recebe **sempre 5% ou 10%**.

### Ledger e escrow

- Split é **contábil interno** (não no PSP). Saque PIX aprovado pelo admin.
- Pagamento → valor do prestador e comissões entram em **pendente** (retido).
- Prestador sinaliza execução; **só o cliente confirma conclusão** → libera para disponível.
- **Pedido ≠ Chamado.** Pedido = transação paga (`ServiceOrder`). Chamado = problema aberto pelo cliente (`ServiceDispute`, A12 → D7): trava o repasse (prestador + comissão do gerente) até o admin liberar 100%, dividir ou reembolsar.

### Fora de escopo de negócio

- Crédito R$ 30 de indicação ao contratante (aparece só no mock A13): **não implementar** até regra própria.
- Split automático no PSP / Connect.
- SMS OTP (auth oficial = e-mail/senha + Google onde existir).

---

## Matching

Broadcast por **cidade + categoria**: pedido OPEN notifica prestadores elegíveis; orçamentos concorrentes; contratante escolhe.

### RN — Ranking suave (A5)

A lista de orçamentos **não esconde** ninguém. Ordena: perfil público mais completo → melhor avaliação → mais jobs pagos → mais recente. Score do perfil: nome (+1), bio (+2), fotos (+2, +1 se ≥3), base GPS + raio (+1).

### RN — Elegibilidade por categoria

| Regra | Detalhe |
|-------|---------|
| Notificação | Só PRESTADOR/GERENTE **ativos na cidade do pedido** e **com a categoria cadastrada** recebem push / registro de notificação. |
| Lista de demandas | Prestador só vê OPEN/QUOTED das categorias que configurou. Sem categorias → lista vazia. |
| Orçamento | Enviar orçamento exige a categoria do pedido no perfil (admin isento). |
| Raio | Se o prestador gravou base GPS + raio (B8) **e** o pedido tem lat/lng, exige distância ≤ raio. Sem geo de um dos lados, vale só cidade + categoria. |
| Sem “fallback aberto” | Prestador **sem** categorias **não** entra no matching (legado removido). |

---

## Chat (pedido pago)

| Regra | Detalhe |
|-------|---------|
| Abertura | Chat liberado só com `ServiceOrder` em **PAID**. |
| Participantes | Contratante do pedido ↔ prestador escolhido (pedido pago). |
| Encerramento | Após `ServiceRequest` em **DONE** ou **CANCELED**, **não** se enviam novas mensagens. Histórico permanece legível. |
| UX (A10 / B12) | Composer bloqueado com aviso; endereço / mapa só enquanto o serviço não está finalizado; respostas rápidas no mobile. |

---

## Auth

| Canal | Método |
|-------|--------|
| Mobile | E-mail + senha; recuperação / troca obrigatória |
| Web painéis | E-mail + senha (+ Google OAuth onde já existir) |

Telas A14–A16 do design (telefone/SMS) mapeiam para login/cadastro/completar perfil **sem SMS**.

Cadastro de prestador exige **código de indicação válido** (gerente ou prestador). Formato: **8 caracteres** A–Z / 0–9 (ex.: `EEL78XDL`), sem hífen — gerado por `referral_service` (o mock `FOZ·7K2M` do design é histórico).

---

## Decisões travadas

| Tema | Decisão |
|------|--------|
| Aceite UI | Hi-fi **47** telas |
| Auth | E-mail/senha (+ Google); sem SMS no escopo |
| Vínculo praça | Usuário → gerente da cidade, obrigatório |
| Indicação | Gerente e prestador podem ter código; split 10% ou 5%+5% |
| Escrow | Liberação após confirmação do cliente |
| Chat | Liberado em PAID; encerrado (sem envio) em DONE/CANCELED |
| Matching | Cidade + categoria obrigatória; raio quando houver geo; A5 ordena por perfil completo |
| KYC prestador | Frente, verso e selfie (arquivo) obrigatórios para entrar na fila D6 |
| PSP | Ledger interno + saque manual; checkout mobile **PIX** (cartão = pós-MVP) |
| Multi-cidade schema | Já existe; 2ª praça operacional = Fase 5 |

---

## Próximo passo

Ver checklist em [`ROADMAP_PRODUTO_FINAL.md`](./ROADMAP_PRODUTO_FINAL.md) — **Fase 5** (2ª praça). Pós-MVP: cartão no checkout, login Google/Apple.
