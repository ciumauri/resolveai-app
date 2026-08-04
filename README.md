# resolveai-app

Marketplace de manutenção, construção e instalação (marido de aluguel).  
Cidade piloto: **Foz do Iguaçu**. Split: **10% plataforma + 10% indicador + 80% prestador**.

Produto e repositório **independentes** do Registraaê. A base técnica (auth, pagamentos, Docker, UI kit) foi herdada e refatorada.

## Documentação

- [Estudo de produto (Fase 0)](docs/ESTUDO_PRODUTO.md)
- [Roadmap dos painéis Admin / Gerente (Fase 3b)](docs/PAINEIS_ROADMAP.md)
- Design hi-fi: `docs/Design do projeto de matching híbrido/`
- Migrations: `apps/backend/alembic/README_RESOLVEAI.md`

## Stack

| Camada | Tech |
|--------|------|
| Web | Next.js (`apps/frontend`) — painéis GERENTE / ADMIN |
| API | FastAPI (`apps/backend`) |
| Mobile | Expo (`apps/mobile`) — CONTRATANTE / PRESTADOR |
| DB | PostgreSQL |

## Fase atual

**3b (painéis v2)** em paralelo com **4 (mobile Expo)**.  
MVP de domínio/split (Fase 2) e painéis mínimos (Fase 3) já entregues. Detalhe das tasks: [PAINEIS_ROADMAP.md](docs/PAINEIS_ROADMAP.md).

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

# Mobile (outro terminal)
cd apps/mobile && npm install && npm start
```

Fluxo de teste: use seed (admin/gerente) no painel web → cadastre prestador no mobile com código + Foz → contratante solicita → prestador orça → contratante aceita e paga.
