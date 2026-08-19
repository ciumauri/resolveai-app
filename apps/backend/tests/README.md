# Testes do backend resolveai-app

Suite pytest com SQLite in-memory (`tests/conftest.py`).

```bash
cd apps/backend
pytest -q
# ou
./run_tests.sh
```

`pythonpath = ["."]` no `pyproject.toml` (e fallback no `conftest.py`) fazem o pacote `app` ser importável sem `PYTHONPATH` manual.

Cobertura principal:

- `role_capabilities` — quem indica / quem presta
- `platform_fee` — split 10/10/80
- `referral_service` — código, anti-autoindicação
- `matching_service` — GERENTE + PRESTADOR elegíveis
- `auth` register — prestador com código; contratante sem
- `admin` promote / categorias / regenerar código
- `marketplace` quote/accept (gerente sem `referred_by`, prestador com indicador)
