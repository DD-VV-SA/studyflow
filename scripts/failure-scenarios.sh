#!/usr/bin/env bash
# Проверка поведения при сбоях (ЛР8, шаг 5.3). Запускает отдельный экземпляр приложения
# на временной базе и свободном порту, ничего не трогает в рабочей базе.
# Запуск из корня проекта: PYTHON=.venv/bin/python bash scripts/failure-scenarios.sh
set -uo pipefail
PY=${PYTHON:-python3}
PORT=${PORT:-8765}
TMP=$(mktemp -d)
export DATABASE_URL="sqlite:///$TMP/studyflow.db" APP_ENV=development LOG_LEVEL=WARNING
FAILED=0
result() { if [ "$2" = "ok" ]; then echo "OK    $1 — $3"; else echo "FAIL  $1 — $3"; FAILED=1; fi; }
code() { curl -s -o /dev/null -w "%{http_code}" "$@"; }

$PY -m uvicorn backend.main:app --port "$PORT" > "$TMP/app.log" 2>&1 &
APP=$!
trap 'kill $APP 2>/dev/null; rm -rf "$TMP"' EXIT
for _ in $(seq 1 30); do curl -s "localhost:$PORT/api/health" > /dev/null && break; sleep 0.3; done

# 1. БД недоступна: файл базы перенесли (INC-001)
mv "$TMP/studyflow.db" "$TMP/moved.db"
READY=$(code "localhost:$PORT/api/health/ready"); LIVE=$(code "localhost:$PORT/api/health")
[ "$READY" = 503 ] && [ "$LIVE" = 200 ] && r=ok || r=fail
result "БД недоступна" $r "readiness $READY (ждём 503), liveness $LIVE (ждём 200)"
mv "$TMP/moved.db" "$TMP/studyflow.db"

# 2. Порт занят: второй экземпляр на том же порту
OUT=$(timeout 10 $PY -m uvicorn backend.main:app --port "$PORT" 2>&1); STATUS=$?
echo "$OUT" | grep -qi "address already in use" && [ $STATUS -ne 0 ] && r=ok || r=fail
result "Порт занят" $r "код выхода $STATUS, «$(echo "$OUT" | grep -i 'already in use' | head -1 | cut -c1-70)»"

# 3. Некорректный .env: опечатка в APP_ENV
OUT=$(APP_ENV=prod timeout 10 $PY -c "import backend.main" 2>&1); STATUS=$?
echo "$OUT" | grep -q "APP_ENV" && [ $STATUS -ne 0 ] && r=ok || r=fail
result "Некорректный .env" $r "код $STATUS: $OUT"

# 4. Нет SECRET_KEY в production
OUT=$(APP_ENV=production SECRET_KEY= timeout 10 $PY -c "import backend.main" 2>&1); STATUS=$?
echo "$OUT" | grep -q "SECRET_KEY" && [ $STATUS -ne 0 ] && r=ok || r=fail
result "Нет SECRET_KEY в production" $r "код $STATUS: $OUT"

# 5. Неизвестный маршрут
BODY=$(curl -s "localhost:$PORT/api/nope")
[ "$BODY" = '{"detail":"Маршрут не найден","code":"not_found"}' ] && r=ok || r=fail
result "Неизвестный маршрут" $r "$(code "localhost:$PORT/api/nope") $BODY"

# 6. Метод не поддерживается
BODY=$(curl -s -X PUT "localhost:$PORT/api/tasks")
echo "$BODY" | grep -q '"code":"method_not_allowed"' && r=ok || r=fail
result "Метод не поддерживается" $r "$(code -X PUT "localhost:$PORT/api/tasks") $BODY"

exit $FAILED
