# Migrations resolveai-app

As migrations do Registraaê (fotos/eventos) foram removidas na Fase 1.

Na Fase 2, gerar schema inicial com Alembic a partir dos models atuais
(User, Wallet, WithdrawalRequest, payment settings, City, Service*, ReferralCode).

```bash
cd apps/backend
alembic revision --autogenerate -m "initial_resolveai_schema"
alembic upgrade head
```
