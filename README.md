# resolveai-app

Marketplace de manutenção, construção e instalação (marido de aluguel).  
Cidade piloto: **Foz do Iguaçu**. Split: **10% plataforma + 10% indicação + 80% prestador** (indicação: **10% gerente** ou **5%+5% prestador+gerente**).

Produto e repositório **independentes** do Registraaê. A base técnica (auth, pagamentos, Docker, UI kit) foi herdada e refatorada.

## Documentação

- **[Produto — fonte de verdade](docs/PRODUTO.md)**
- **[Telas e fluxos (47)](docs/TELAS_E_FLUXOS.md)**
- **[Roadmap produto final](docs/ROADMAP_PRODUTO_FINAL.md)**
- **[CI/CD e deploy no droplet](docs/CI_CD_SETUP.md)**
- [Estudo Fase 0 (histórico)](docs/ESTUDO_PRODUTO.md)
- [Painéis 3b (arquivado)](docs/PAINEIS_ROADMAP.md)
- Aceite visual: `docs/MVP design completo e fluxos fechados/` (47 telas)
- Migrations: `apps/backend/alembic/README_RESOLVEAI.md`

## Stack

| Camada | Tech |
|--------|------|
| Web | Next.js (`apps/frontend`) — painéis GERENTE / ADMIN |
| API | FastAPI (`apps/backend`) |
| Mobile | Expo (`apps/mobile`) — CONTRATANTE / PRESTADOR |
| DB | PostgreSQL |

## Fase atual

**4a** — fechar gaps do fluxo feliz + ledger cidade/5/5.  
Detalhe: [ROADMAP_PRODUTO_FINAL.md](docs/ROADMAP_PRODUTO_FINAL.md).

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

Fluxo de teste: use seed (admin/gerente) no painel web → cadastre prestador no mobile com código + Foz → contratante solicita → prestador orça → contratante aceita e paga → confirma conclusão.
