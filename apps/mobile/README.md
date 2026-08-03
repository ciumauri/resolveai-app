# Mobile — Resolveaí (Expo)

App Expo Router para **contratante** (A1–A9) e **prestador** (B1–B6).

## Setup

```bash
cd apps/mobile
cp .env.example .env   # opcional
npm start
```

Variável: `EXPO_PUBLIC_API_URL` (padrão: `http://<LAN-IP>:8000` ou `http://localhost:8000`).

## Fluxos

- **Contratante:** entrada → categorias → descrever → publicado (N notificados) → orçamentos → checkout PIX/manual → recibo
- **Prestador:** código de indicação → feed → orçar (split ao vivo) → job → carteira
