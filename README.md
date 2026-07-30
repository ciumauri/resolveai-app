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

**Fase 2 (MVP web):** cidades/categorias, solicitação → orçamento → aceite → pagamento manual + ledger 10/10/80, código de indicação, carteiras.

## Subir local

```bash
# DB + migrate + seed
cp env.example .env   # ajuste DATABASE_URL
cd apps/backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
python scripts/seed_resolveai.py   # imprime código do gerente

uvicorn app.main:app --reload --port 8000

# Web (outro terminal)
cd ../.. && pnpm install && pnpm dev:frontend
```

Fluxo de teste: cadastre gerente (ou use seed) → copie código → cadastre prestador com código + Foz → contratante solicita → prestador orça → contratante aceita e paga.
