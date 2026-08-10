# CI/CD — Resolveaí (GitHub Actions)

Deploy automático no droplet DigitalOcean via SSH.

## Pré-requisitos

1. Repositório: `https://github.com/ciumauri/resolveai-app`
2. Servidor: `root@64.23.143.175`
3. Secrets no GitHub (**Settings → Secrets and variables → Actions**):

| Secret | Valor |
|--------|--------|
| `SSH_PRIVATE_KEY` | Chave privada com acesso SSH ao droplet |
| `SERVER_USER` | `root` |
| `SERVER_HOST` | `64.23.143.175` |

## Como funciona

1. Push em `test` ou `main` (ou **Actions → Deploy Resolveaí → Run workflow**)
2. O workflow envia compose, backend, frontend e nginx para `/opt/repositories/resolveai-app`
3. Roda `docker compose -f docker-compose.resolveai.yml up -d --build`
4. Health check em `http://HOST:8003/health`

## Bootstrap (primeira vez)

No servidor, **antes** do primeiro Actions:

```bash
ssh root@64.23.143.175
mkdir -p /opt/repositories/resolveai-app
cd /opt/repositories/resolveai-app
nano .env   # ver bloco abaixo
```

Exemplo de `.env` (acesso por IP até o Cloudflare):

```bash
POSTGRES_USER=resolveai_user
POSTGRES_PASSWORD=GERE_SENHA_FORTE
POSTGRES_DB=resolveai

SECRET_KEY=GERE_CHAVE_LONGA
DEBUG=false
ENVIRONMENT=production

BACKEND_PORT=8003
FRONTEND_PORT=3003

FRONTEND_URL=http://app.resolveai.temp
API_PUBLIC_URL=http://api.resolveai.temp
CORS_ORIGINS=http://app.resolveai.temp,http://localhost:3000,http://localhost:8081
TRUSTED_HOSTS=api.resolveai.temp,app.resolveai.temp,64.23.143.175,localhost,127.0.0.1,resolveai-backend
TRUST_PROXY_HEADERS=true

NEXT_PUBLIC_SERVER_URL=http://api.resolveai.temp
NEXT_PUBLIC_SITE_URL=http://app.resolveai.temp
NEXT_PUBLIC_STORAGE_CDN_HOST=cdn.resolveai.app

# Opcionais
MERCADO_PAGO_ACCESS_TOKEN=
MERCADO_PAGO_PUBLIC_KEY=
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=
NN_APP_ID=0
NN_APP_TOKEN=
SENDGRID_API_KEY=
```

> Em produção o backend **rejeita** `TRUSTED_HOSTS=*`. Liste o IP (ou domínio Cloudflare) e `resolveai-backend`.

Depois rode o workflow (ou, no servidor, com o código já sincronizado):

```bash
cd /opt/repositories/resolveai-app
docker compose -f docker-compose.resolveai.yml up -d --build
curl -fsS http://127.0.0.1:8003/health
```

Seed inicial (admin/gerente), se a base estiver vazia:

```bash
docker exec -it resolveai-backend python scripts/seed_resolveai.py
```

## URLs temporárias (sem domínio Cloudflare)

O firewall da DigitalOcean só libera **22 / 80 / 443** (igual Registraaê e TubeQuant).  
As portas `8001`/`8002`/`8003` no Docker são **só no host** — o público entra assim:

`Cloudflare ou IP:80/443` → nginx do host → `localhost:8001|8002|8003`

Até ter domínio no Cloudflare, o Resolveaí está no **IP na porta 80**:

| Serviço | URL |
|---------|-----|
| Painel | http://64.23.143.175/ |
| API health | http://64.23.143.175/health |

(Não use `:8003` ou `:3003` no browser — o firewall cloud bloqueia.)

Quando o domínio Cloudflare existir: criar sites no nginx do host no mesmo padrão de `api.registraae.com` → `proxy_pass http://localhost:8003` (API) e o app → `localhost:3003`.

## Cloudflare (quando o domínio existir)

1. DNS: `A` / `AAAA` de `app.` e `api.` (ou apex) → `64.23.143.175` (proxied).
2. SSL/TLS: **Full** (ou Full strict com Origin Certificate).
3. Copie e adapte os templates:
   - `nginx/conf.d/api.resolveai.example.conf`
   - `nginx/conf.d/app.resolveai.example.conf`
4. Atualize `.env` com HTTPS (`FRONTEND_URL`, `API_PUBLIC_URL`, `CORS_ORIGINS`, `NEXT_PUBLIC_*`) e faça redeploy (rebuild do frontend é obrigatório).
5. No mobile: `EXPO_PUBLIC_API_URL=https://api.SEU_DOMINIO`.

## Logs

```bash
ssh root@64.23.143.175
cd /opt/repositories/resolveai-app
docker compose -f docker-compose.resolveai.yml logs -f
```

## Troubleshooting

- **Permission denied (publickey):** confira `SSH_PRIVATE_KEY` e `authorized_keys` no droplet.
- **`.env` ausente:** o workflow falha de propósito até o bootstrap.
- **OOM no build:** droplet com ~4 GiB; stack sem Redis/Celery. Pare workers pesados temporariamente ou faça build em horário de baixa carga.
- **Health fail:** `docker compose -f docker-compose.resolveai.yml ps` e logs do `resolveai-backend`.
