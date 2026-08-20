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

> **Erro comum:** workflow diz que `SSH_PRIVATE_KEY` está vazia mesmo depois de “adicionar”:
>
> 1. Tem que ser **Repository secrets** em  
>    https://github.com/ciumauri/resolveai-app/settings/secrets/actions  
>    (aba **Actions** → seção **Repository secrets**).  
>    Se estiver só em **Environments** (ex.: `production`), o job **não vê**.
> 2. Nomes **exatos**: `SSH_PRIVATE_KEY`, `SERVER_HOST`, `SERVER_USER`
> 3. Depois de criar/editar, **Re-run** o workflow (ou push em `main`)
> 4. Valor de `SSH_PRIVATE_KEY` = saída completa de `cat ~/.ssh/id_rsa`
>
> ```bash
> gh auth login
> ./scripts/setup-github-deploy-secrets.sh
> ```

## Como funciona

1. Push em `main` (ou **Actions → Deploy Resolveaí → Run workflow**)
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

Exemplo de `.env` (Cloudflare + Vercel, padrão TubeQuant):

```bash
POSTGRES_USER=resolveai_user
POSTGRES_PASSWORD=GERE_SENHA_FORTE
POSTGRES_DB=resolveai

SECRET_KEY=GERE_CHAVE_LONGA
DEBUG=false
ENVIRONMENT=production

BACKEND_PORT=8003
FRONTEND_PORT=3003

FRONTEND_URL=https://resolveai-app-delta.vercel.app
API_PUBLIC_URL=https://api-resolveai.registraae.com
CORS_ORIGINS=https://resolveai-app-delta.vercel.app,https://resolveai.registraae.com,http://localhost:3000,http://localhost:8081
TRUSTED_HOSTS=api-resolveai.registraae.com,resolveai.registraae.com,64.23.143.175,localhost,127.0.0.1,resolveai-backend
TRUST_PROXY_HEADERS=true

NEXT_PUBLIC_SERVER_URL=https://api-resolveai.registraae.com
NEXT_PUBLIC_API_URL=https://api-resolveai.registraae.com
NEXT_PUBLIC_SITE_URL=https://resolveai-app-delta.vercel.app
NEXT_PUBLIC_STORAGE_CDN_HOST=cdn.resolveai.app

# Opcionais
MERCADO_PAGO_ACCESS_TOKEN=
MERCADO_PAGO_PUBLIC_KEY=
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=
EXPO_ACCESS_TOKEN=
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

A API pública de produção é **`https://api-resolveai.registraae.com`** (mesmo padrão de `api.registraae.com` / TubeQuant).

`resolveai.app` ainda está na Namecheap (parking). Quando a zona for para a Cloudflare, pode trocar para `api.resolveai.app`.

## Cloudflare — API de produção

Domínio da API: **`api-resolveai.registraae.com`** (zona `registraae.com`)

1. DNS: tipo `A` | nome `api-resolveai` | conteúdo `64.23.143.175` | Proxy **ON**.
   Não use CNAME para a Vercel neste host — o front é que aponta para a Vercel (`resolveai.registraae.com`).
2. SSL/TLS da zona: **Flexible** (nginx do host na 80) ou **Full** com certificado no origin.
3. Site do host: `nginx/conf.d/api-resolveai.registraae.com.conf` → `proxy_pass http://127.0.0.1:8003`.
4. `.env` do droplet: `API_PUBLIC_URL`, `CORS_ORIGINS`, `TRUSTED_HOSTS` e recreate do backend.
5. Vercel (projeto `resolveai-app`):
   - `NEXT_PUBLIC_SERVER_URL=https://api-resolveai.registraae.com`
   - `NEXT_PUBLIC_API_URL=https://api-resolveai.registraae.com`
   - Rebuild obrigatório.
6. Mobile: `EXPO_PUBLIC_API_URL=https://api-resolveai.registraae.com`.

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
