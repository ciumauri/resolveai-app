# Testes do backend resolveai-app

Suite pytest com SQLite in-memory (`tests/conftest.py`).

```bash
cd apps/backend
export DATABASE_URL=sqlite://
export RATE_LIMIT_ENABLED=false
pytest tests/ -v
# ou
./run_tests.sh
```

Cobertura principal:

- `role_capabilities` — quem indica / quem presta
- `platform_fee` — split 10/10/80
- `referral_service` — código, anti-autoindicação
- `matching_service` — GERENTE + PRESTADOR elegíveis
- `auth` register — prestador com código; contratante sem
- `admin` promote / categorias / regenerar código
- `marketplace` quote/accept (gerente sem `referred_by`, prestador com indicador)
