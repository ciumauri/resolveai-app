# Roadmap — produto final (47 telas)

Fonte de verdade: [`PRODUTO.md`](./PRODUTO.md). Matriz: [`TELAS_E_FLUXOS.md`](./TELAS_E_FLUXOS.md).

Aceite visual: [hi-fi 47 telas](./MVP%20design%20completo%20e%20fluxos%20fechados/Resolveai%20App.dc.html).  
Design de 24 telas ([matching híbrido](./Design%20do%20projeto%20de%20matching%20híbrido/)): **superseded**.

```mermaid
flowchart LR
  docs[FaseDocs] --> close[F4a_CloseGaps]
  close --> kyc[F4b_KYC]
  kyc --> chat[F4c_Chat]
  chat --> dispute[F4d_Disputa]
  dispute --> polish[F4e_Polish]
  polish --> city[F5_MultiCidade]
```

---

## Fase Docs — documentação alinhada

**Critério de pronto:** docs canônicos publicados; estudo/painéis arquivados; READMEs apontam para cá.

- [x] `PRODUTO.md` (gerente da cidade + split 10 ou 5+5)
- [x] `TELAS_E_FLUXOS.md` (47 telas)
- [x] Este roadmap
- [x] `ESTUDO_PRODUTO.md` / `PAINEIS_ROADMAP.md` / READMEs atualizados
- [x] Design 24 marcado como histórico

---

## Fase 4a — Fluxo feliz + ledger cidade/5/5

**Dependências:** Fase Docs.  
**Telas:** A3, A7, A9, A13, B4, B5; C3; recibo/painéis.  
**APIs / models:** vínculo usuário↔gerente da cidade; freeze de comissão no `ServiceOrder`; `ledger_service`.

**Critério de pronto:** pedido com fotos; PIX + cartão no mobile; split correto (gerente sempre 5% ou 10%); confirmação do cliente libera wallet; Conta A13 com PIX/endereço básico.

### Ledger e praça

- [x] Modelo: cidade com `manager_user_id` (um gerente por praça)
- [x] Cadastro associa usuário à cidade e ao gerente da cidade
- [x] `ServiceOrder` congela `city_manager_user_id`, `referred_by_user_id` (se prestador), `manager_fee`, `referrer_fee` (0 ou 5%), `platform_fee`, `provider_net`
- [x] Regra: indicação gerente → manager 10%; indicação prestador → manager 5% + referrer 5%
- [x] `ledger_service` credita os dois destinatários (hold → release na confirmação)
- [x] Recibo mobile + preview orçamento + painéis C3/admin pedidos exibem o split real
- [x] Testes de ledger (gerente 10%; prestador+gerente 5+5)
- [x] Painéis D8 detalhe, D9 gerentes, C6 indicado (onda painéis)

### Gaps de UX do fluxo feliz

- [x] Upload de fotos no pedido (A3) via storage R2/S3 *(fallback disco local)*
- [x] Fotos antes/depois no job (B5)
- [x] Checkout cartão na UI mobile (A7) — *stub “em breve”; PIX ok*
- [ ] Deep-link / abertura correta a partir de `ServiceRequestNotification` (push real pode ficar para depois)
- [x] Conta A13: chave PIX + endereços salvos (sem crédito R$ 30)
- [x] README mobile alinhado ao status real

---

## Fase 4b — Onboarding KYC

**Dependências:** 4a (vínculo cidade/gerente).  
**Telas:** B7, B8, B9, B10, D6.

**Critério de pronto:** prestador novo não orça até admin aprovar na fila D6.

- [ ] Upload docs (CPF, doc frente/verso, selfie) — B7 *(shell UX em `/onboarding/documentos`)*
- [ ] Categorias (até 3), raio, dias — B8 *(shell + categorias API)*
- [ ] Chave PIX no onboarding — B9 *(salva PIX; falta gate KYC)*
- [ ] Estado “em análise” / acesso limitado — B10 *(shell; gate orçar API pendente)*
- [ ] Admin D6: fila, aprovar, pedir novo doc
- [ ] Gate API: bloquear quote se não `verified`

---

## Fase 4c — Chat

**Dependências:** fluxo pago (endereço só pós-pagamento).  
**Telas:** A10, B12.

**Critério de pronto:** thread por pedido; mensagens persistidas; prestador com ações “a caminho / cheguei”.

- [ ] Model `ServiceMessage` (ou equivalente) + endpoints
- [x] UI A10 (contratante) e B12 (prestador) — *local até sync*
- [x] Endereço liberado no chat após PAID *(UI)*
- [x] Ações de status de deslocamento (prestador) *(chips locais)*

---

## Fase 4d — Disputa / escrow retido

**Dependências:** escrow já em hold até confirmação; idealmente 4c.  
**Telas:** A12, D7, D8.

**Critério de pronto:** chamado trava repasse; admin libera / divide / reembolsa; timeline no pedido.

- [x] Model `ServiceDispute` / chamado + motivos
- [x] UI A12 abrir chamado (API `POST /service-orders/{id}/disputes` ✅)
- [x] Travar release do ledger enquanto aberto
- [x] Admin D7: liberar 100% / dividir / reembolsar (comissão do gerente segue destino do prestador)
- [x] Admin D8: detalhe pedido com timeline + lançamentos + badge chamado aberto

---

## Fase 4e — Polish das superfícies

**Dependências:** 4a–4d conforme prioridade visual.  
**Telas:** B11, B13, C6, D9; nav gerente.

**Critério de pronto:** telas restantes do hi-fi utilizáveis sem stub crítico.

- [x] B11 agenda: abas Agendados / Orçados
- [ ] B13 editar perfil público (bio, fotos)
- [x] C6 detalhe do indicado
- [x] D9 gerentes via Usuários + amarrar cidade (sem tela `/admin/gerentes` no nav)
- [x] Nav gerente: Carteira + código no shell (Convidar = CTA)
- [ ] Crédito R$ 30 contratante: **não fazer** (sem regra em `PRODUTO.md`)

---

## Fase 5 — Multi-cidade

**Dependências:** produto final estável em Foz; gerente por cidade (4a).

**Critério de pronto:** segunda cidade ativa sem mudança de schema; matching e comissão isolados por praça.

- [ ] Seed / ativar 2ª cidade + gerente
- [ ] Validar matching só na cidade do pedido
- [ ] Validar comissão sempre para o gerente da cidade do serviço
- [ ] Ops: toggle D3 em produção

---

## Já entregue (contexto)

| Fase | Status |
|------|--------|
| 0–3 domínio, split base, painéis | ✅ |
| 3b painéis v2 | ✅ — ver [`PAINEIS_ROADMAP.md`](./PAINEIS_ROADMAP.md) (arquivado) |
| 4 mobile fluxo feliz base + reviews + escrow confirmação | ✅ parcial (gaps na 4a) |

Atualizar checkboxes neste arquivo conforme as tasks forem concluídas.
