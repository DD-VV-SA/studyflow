#!/usr/bin/env bash
# Полная проверка перед коммитом — те же шаги, что в CI (.github/workflows/ci.yml).
# Запуск из корня проекта с активированным .venv: bash scripts/check.sh
set -euo pipefail
cd "$(dirname "$0")/.."

echo "=== Lint (backend) ==="
ruff check .
ruff format --check .

echo "=== Types (frontend) ==="
(cd frontend && npx tsc --noEmit)

echo "=== Lint (frontend) ==="
(cd frontend && npm run lint)

echo "=== Contrast (design tokens, WCAG AA) ==="
node scripts/contrast-check.mjs > /dev/null

echo "=== Tests (backend) ==="
pytest -q --no-header

echo "=== Tests (frontend) ==="
(cd frontend && npm test -- --run)

echo "=== Contract ==="
pytest backend/tests/test_contract.py -q --no-header

echo "=== OpenAPI validation ==="
python -m openapi_spec_validator docs/openapi.json

echo "=== All checks passed ==="
