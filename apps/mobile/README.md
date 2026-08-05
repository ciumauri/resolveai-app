# Mobile — Resolveaí (Expo)

App Expo Router alinhado ao hi-fi de **47 telas** ([aceite visual](../../docs/MVP%20design%20completo%20e%20fluxos%20fechados/Resolveai%20App.dc.html)).  
Tokens: Archivo + Instrument Sans, cream/ink/brand. Regras: [`docs/PRODUTO.md`](../../docs/PRODUTO.md). Matriz: [`docs/TELAS_E_FLUXOS.md`](../../docs/TELAS_E_FLUXOS.md).

## Setup

```bash
cd apps/mobile
cp .env.example .env   # opcional
npm start
```

Variável: `EXPO_PUBLIC_API_URL` (padrão: `http://<LAN-IP>:8000` ou `http://localhost:8000`).

## Mapa de telas (status)

| Código | Rota | Status |
|--------|------|--------|
| A1 | `/` | ✅ Entrada |
| A2 | `/(contratante)` | ✅ Home categorias |
| A3 | `/(contratante)/descrever` | ⚠️ Fotos pendentes |
| A4 | `/(contratante)/pedido/[id]` | ✅ Publicado |
| A5 | `…/orcamentos` | ⚠️ Chat stub |
| A6 | `/(contratante)/prestador/[id]` | ✅ Perfil prestador |
| A7 | `/(contratante)/checkout/[orderId]` | ⚠️ PIX ok; cartão stub |
| A8 | `…/andamento` | ✅ Em andamento + confirmação |
| A9 | `…/recibo` | ⚠️ Reviews ✅; split 5/5 pendente (Fase 4a) |
| A10 | — | ❌ Chat |
| A11 | `/(contratante)/pedidos` | ⚠️ Histórico parcial |
| A12 | — | ❌ Disputa |
| A13 | `/(contratante)/conta` | ⚠️ Conta básica |
| A14–A16 | `/login`, `/cadastro`, `/recuperar-senha`, `/nova-senha` | ✅ Auth e-mail/senha (não SMS) |
| B1/B2 | `/prestador-codigo` | ✅ Código indicação |
| B3 | `/(prestador)` | ✅ Demandas |
| B4 | `/(prestador)/orcar/[id]` | ⚠️ Orçar; preview 5/5 pendente |
| B5 | `/(prestador)/job/[id]` | ⚠️ Job; fotos stub; reviews ✅ |
| B6 | `/(prestador)/carteira` | ✅ Carteira |
| B7–B10 | — | ❌ Onboarding KYC |
| B11 | `/(prestador)/jobs` | ⚠️ Lista; agenda do design incompleta |
| B12 | — | ❌ Chat a caminho |
| B13 | `/(prestador)/conta` | ⚠️ Perfil editável incompleto |

Auth: e-mail/senha. Indicação: código de **gerente** ou **prestador** (split documentado em `PRODUTO.md`).
