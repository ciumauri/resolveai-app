# resolveai-app

Marketplace de manutenção, construção e instalação (marido de aluguel).  
Cidade piloto: **Foz do Iguaçu**. Split: **10% plataforma + 10% indicador + 80% prestador**.

Produto e repositório **independentes** do Registraaê. A base técnica (auth, pagamentos, Docker, UI kit) foi herdada e refatorada.

## Documentação

- [Estudo de produto (Fase 0)](docs/ESTUDO_PRODUTO.md)
- Migrations: `apps/backend/alembic/README_RESOLVEAI.md`

## Stack

| Camada | Tech |
|--------|------|
| Web | Next.js (`apps/frontend`) |
| API | FastAPI (`apps/backend`) |
| Mobile | Placeholder Expo (`apps/mobile`) — Fase 4 |
| DB | PostgreSQL |

## Fase atual

**Fase 1 (skeleton):** monorepo, strip do domínio foto/evento, roles CONTRATANTE/PRESTADOR/GERENTE/ADMIN, auth + admin gateways, home resolveai-app.

Próximo: **Fase 2** — City, categorias, solicitação/orçamento, pagamento, ledger 10/10/80.

## Desenvolvimento

```bash
# API
cd apps/backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# Web
pnpm install
pnpm dev:frontend
```

Ou Docker: `docker compose up` (ajuste `.env` a partir de `env.example`).
