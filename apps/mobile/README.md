# Mobile — Resolveaí (Expo)

App Expo Router alinhado ao design **matching híbrido** (A1–A9 / B1–B6): Archivo + Instrument Sans, tokens cream/ink/brand.

## Setup

```bash
cd apps/mobile
cp .env.example .env   # opcional
npm start
```

Variável: `EXPO_PUBLIC_API_URL` (padrão: `http://<LAN-IP>:8000` ou `http://localhost:8000`).

## Mapa de telas

| Código | Rota | Papel |
|--------|------|--------|
| A1 | `/` | Entrada |
| A2 | `/(contratante)` | Home categorias |
| A3 | `/(contratante)/descrever` | Descrever |
| A4 | `/(contratante)/pedido/[id]` | Publicado |
| A5 | `…/orcamentos` | Orçamentos |
| A6 | `/(contratante)/prestador/[id]` | Perfil prestador |
| A7 | `/(contratante)/checkout/[orderId]` | Checkout |
| A8 | `…/andamento` | Em andamento |
| A9 | `…/recibo` | Recibo + split |
| B1/B2 | `/prestador-codigo` | Código indicação |
| B3 | `/(prestador)` | Demandas |
| B4 | `/(prestador)/orcar/[id]` | Orçar |
| B5 | `/(prestador)/job/[id]` | Job |
| B6 | `/(prestador)/carteira` | Carteira |

Chat, upload de fotos, cartão Stripe e avaliação persistida: stubs honestos (“em breve”) conforme o plano.
