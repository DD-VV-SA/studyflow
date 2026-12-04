#!/usr/bin/env bash
# Smoke-тест развёрнутого приложения: bash scripts/smoke.sh [http://localhost:8000]
# Проверяет поведение, а не только «200»: 422 на неверных данных, 404 на удалённом.
set -euo pipefail
BASE_URL=${1:-http://localhost:8000}
PY=${PYTHON:-python3}
json() { $PY -c "import sys, json; print(json.load(sys.stdin)$1)"; }
code() { curl -s -o /dev/null -w "%{http_code}" "$@"; }

echo "1. Liveness"
curl -fsS "$BASE_URL/api/health" | grep -q '"status":"ok"' || { echo "FAIL health"; exit 1; }

echo "2. Readiness"
curl -fsS "$BASE_URL/api/health/ready" | grep -q '"database":"ok"' || { echo "FAIL ready"; exit 1; }

echo "3. Если readiness = 200, API действительно работает с базой"
[ "$(code "$BASE_URL/api/tasks?limit=1")" = "200" ] || { echo "FAIL: ready=200, а /api/tasks не 200"; exit 1; }

echo "4. OpenAPI"
curl -fsS "$BASE_URL/openapi.json" | grep -q '"openapi"' || { echo "FAIL openapi"; exit 1; }

echo "5. Создание дисциплины и задачи"
COURSE_ID=$(curl -fsS -X POST "$BASE_URL/api/courses" -H "Content-Type: application/json" \
  -d "{\"name\":\"Smoke $(date +%s%N)\"}" | json "['id']")
TASK_ID=$(curl -fsS -X POST "$BASE_URL/api/tasks" -H "Content-Type: application/json" \
  -d "{\"title\":\"Проверка развёртывания\",\"course_id\":\"$COURSE_ID\"}" | json "['id']")
echo "   задача $TASK_ID"

echo "6. Задача видна в списке дисциплины"
curl -fsS "$BASE_URL/api/tasks?course_id=$COURSE_ID" | grep -q "$TASK_ID" || { echo "FAIL list"; exit 1; }

echo "7. Валидация (ожидаем 422)"
CODE=$(code -X POST "$BASE_URL/api/tasks" -H "Content-Type: application/json" -d '{"title":""}')
[ "$CODE" = "422" ] || { echo "FAIL validation, got $CODE"; exit 1; }

echo "8. Дисциплину с задачей удалить нельзя (409)"
[ "$(code -X DELETE "$BASE_URL/api/courses/$COURSE_ID")" = "409" ] || { echo "FAIL 409"; exit 1; }

echo "9. Удаление задачи и дисциплины, повторное удаление — 404"
[ "$(code -X DELETE "$BASE_URL/api/tasks/$TASK_ID")" = "204" ] || { echo "FAIL delete task"; exit 1; }
[ "$(code -X DELETE "$BASE_URL/api/tasks/$TASK_ID")" = "404" ] || { echo "FAIL repeat delete"; exit 1; }
[ "$(code -X DELETE "$BASE_URL/api/courses/$COURSE_ID")" = "204" ] || { echo "FAIL delete course"; exit 1; }

echo "=== SMOKE PASSED ($BASE_URL) ==="
