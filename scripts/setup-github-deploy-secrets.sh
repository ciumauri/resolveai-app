#!/usr/bin/env bash
# Configura secrets do GitHub Actions para deploy no droplet (mesmo padrão tubequant).
# Uso: ./scripts/setup-github-deploy-secrets.sh
# Requer: gh auth login

set -euo pipefail

REPO="${GITHUB_REPO:-ciumauri/resolveai-app}"
KEY_FILE="${DEPLOY_KEY_FILE:-$HOME/.ssh/id_rsa}"
SERVER_HOST="${SERVER_HOST:-64.23.143.175}"
SERVER_USER="${SERVER_USER:-root}"

if ! command -v gh >/dev/null 2>&1; then
  echo "Instale o GitHub CLI: https://cli.github.com/"
  exit 1
fi

if ! gh auth status >/dev/null 2>&1; then
  echo "Faça login: gh auth login"
  exit 1
fi

if [ ! -f "$KEY_FILE" ]; then
  echo "Chave privada não encontrada: $KEY_FILE"
  echo "Defina DEPLOY_KEY_FILE=/caminho/da/chave ou gere uma com ssh-keygen."
  exit 1
fi

echo "Repositório: $REPO"
echo "Chave: $KEY_FILE"
echo "Servidor: ${SERVER_USER}@${SERVER_HOST}"
echo ""
read -r -p "Continuar? [y/N] " ans
if [ "${ans,,}" != "y" ]; then
  echo "Cancelado."
  exit 0
fi

gh secret set SSH_PRIVATE_KEY -R "$REPO" < "$KEY_FILE"
gh secret set SERVER_HOST -R "$REPO" -b "$SERVER_HOST"
gh secret set SERVER_USER -R "$REPO" -b "$SERVER_USER"

echo ""
echo "Secrets configurados. Rode o workflow:"
echo "  gh workflow run deploy.yml -R $REPO --ref main"
echo "Ou: GitHub → Actions → Deploy Resolveaí → Run workflow"
