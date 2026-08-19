#!/bin/bash
# Suite de testes do domínio resolveai-app
set -e
cd "$(dirname "$0")"

if ! command -v pytest &> /dev/null; then
  echo "pytest não encontrado. Instale com: pip install -r requirements.txt"
  exit 1
fi

export DATABASE_URL="${DATABASE_URL:-sqlite://}"
export SECRET_KEY="${SECRET_KEY:-pytest-secret-key}"
export RATE_LIMIT_ENABLED=false
export ENVIRONMENT=development
export PYTHONPATH="${PYTHONPATH:-.}"

echo "Executando pytest..."
pytest tests/ -v --tb=short --cov=app --cov-report=term-missing "$@"
