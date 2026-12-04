# Отчёт ЛР № 8: развёртывание и сопровождение

Ветка `feature/deploy`, слита в `main`, тег `lr8`.

## 1. Окружение и конфигурация

Поиск захардкоженных значений (шаг 1.1):

```bash
grep -rn "localhost\|127.0.0.1\|sqlite:///\|SECRET\|PASSWORD" backend/ --include="*.py" | grep -v test_
```

Нашлись: путь к базе и адрес CORS (уже в `os.getenv` с умолчаниями), версия `0.2.0`
в `main.py`, префикс `/api` в роутере. Всё перенесено в `backend/config.py` (pydantic-settings):
`APP_ENV`, `SECRET_KEY`, `LOG_LEVEL`, `DATABASE_URL`, `API_PREFIX`, `CORS_ORIGINS`.
Секретов в коде не было.

`SECRET_KEY` пока ничем не используется (авторизации в проекте нет — PRD, Won't have), но
проверка обязательности в production сделана по методичке: это задел и защита от привычки
разворачивать с ключом из примера. Ключ `change-me` из `.env.example` тоже отклоняется.

Зависимости: `requirements.txt` — `pip freeze` чистого окружения с одними runtime-пакетами
(17 строк, все версии точные); `requirements-dev.txt` — `-r requirements.txt` плюс 24 пакета
для тестов, линтера, покрытия и валидации OpenAPI.

**Запуск из чистого клона** (шаг 1.5): `git clone` → venv → `pip install -r requirements.txt`
→ `cp .env.example .env` → `uvicorn` — заработало с первого раза: health 200, readiness 200,
создание дисциплины 201. В том же клоне `pytest` (99 на тот момент), `npm ci`, `tsc`, `npm test`
(35) и `npm run build` прошли. Замечание: в логе дублировались строки запросов (наш middleware
и access-лог uvicorn) — в контейнере access-лог uvicorn выключен (`--no-access-log`).

## 2. Развёртывание

| Способ | Работает | Замечания |
|---|---|---|
| Локальный запуск | да | smoke пройден (`localhost:8001`) |
| Docker (один контейнер) | да | 241 МБ, пользователь `app`, HEALTHCHECK `healthy` |
| Docker Compose (api + web) | да | smoke пройден на 8000 и через nginx на 8080 |
| Из чистого клона | да | см. раздел 1 |

**Что не заработало при первом развёртывании:**

| Симптом | Причина | Как исправлено |
|---|---|---|
| `pip install` в `docker build` падал с `CERTIFICATE_VERIFY_FAILED` | Сборка шла через прокси со своим сертификатом (типично для корпоративных и университетских сетей) | Необязательный build-secret `ca`: `docker build --secret id=ca,src=ca.crt …`; без него сборка обычная |
| В образе лежали `backend/**/__pycache__` | Шаблон `__pycache__` в `.dockerignore` действует только для корня контекста | `**/__pycache__`, `**/*.pyc`; проверено `find /app -name __pycache__` → 0 |
| `docker compose up`: порт 8000 занят | Работал локальный `uvicorn` из ЛР № 7 | Остановлен; compose сообщил причину понятно |
| Клиентский `X-Request-ID` не доходил до логов бэкенда | nginx всегда ставил свой `$request_id` | `map`: свой id генерируется, только если клиент не прислал |
| Smoke через порт 8080 падал на `/openapi.json` | nginx проксировал только `/api/` | Добавлено проксирование `/openapi.json` и `/docs` |
| `web` перезапускался: `host not found in upstream "api"` | Особенность песочницы, где делалась работа: не работал встроенный DNS Docker (127.0.0.11) | Для проверки — временный override со статическим IP (не в репозитории). На обычной машине с Docker Desktop не нужен |

Содержимое образа бэкенда (`docker run --rm studyflow-api:1.0.0 ls -la /app`): только `backend/`
без `tests/`, без `.git`, `.venv`, `node_modules`, `.env`, `*.db`, документации и фронтенда.

## 3. Health-check и наблюдаемость

- Liveness (`/api/health`) не зависит от БД: да (тест подменяет проверку базы на падающую — liveness 200).
- Readiness (`/api/health/ready`) возвращает 503 при недоступной БД: да — после INC-001 проверяет и наличие файла базы.
- `X-Request-ID` проставляется и попадает в логи: да; небезопасный id (длиннее 64 символов, спецсимволы) заменяется новым.
- Персональные данные не утекают в логи: да. Проверка: задача «Иван Петров, ivan@example.com»
  создана через nginx с `X-Request-ID: pii-check-2`; в `docker compose logs api` строка запроса
  с этим id есть, а `grep ivan@example.com` — 0 совпадений. Плюс автотест `test_request_log_has_no_personal_data`.

Пример строки лога в production:

```json
{"time": "2026-12-04T18:08:26.697+00:00", "level": "INFO", "logger": "studyflow", "message": "request", "request_id": "pii-check-2", "method": "POST", "path": "/api/tasks", "status": 201, "duration_ms": 7.5}
```

## 4. CI

| Проверка | Локально | В CI |
|---|---|---|
| `ruff check .` | да | шаг `backend` |
| `ruff format --check .` | да | шаг `backend` |
| `pytest -q` | да, 100 | шаг `backend` (с покрытием) |
| `npx tsc --noEmit` | да | шаг `frontend` |
| `npm test` | да, 35 | шаг `frontend` |
| Контрактный тест | да | шаг `backend` |
| Валидация OpenAPI | да | шаг `backend` |
| Контраст токенов | да | шаг `frontend` |
| Сборка образа | да | шаг `build` + smoke контейнера + отказ без `SECRET_KEY` |

Синтаксис `.github/workflows/ci.yml` проверен `actionlint` — без замечаний. Сам GitHub Actions
запускается после `git push` в репозиторий на GitHub; все его шаги выполнены локально.

**План Б при недоступности CI:** `bash scripts/check.sh` перед каждым коммитом (обязательно),
локальный GitLab CI / Jenkins с теми же шагами (`docs/CI.md`).

## 5. Тестирование работоспособности

- Smoke-тест проходит локально: да (`http://localhost:8001`).
- Smoke-тест проходит в контейнере: да (`http://localhost:8000` и через nginx `http://localhost:8080`).
- Производительность: **5.2 мс** на запрос напрямую и **4.2 мс** через nginx
  (100 последовательных `GET /api/tasks`, в базе 1002 задачи) — NFR-1 (< 100 мс) выполняется с запасом.

**Поведение при сбоях** (`scripts/failure-scenarios.sh`, все 6 — OK):

| Сценарий | Фактическое поведение | Соответствует ожиданию |
|---|---|---|
| БД недоступна | readiness 503, liveness 200 (до INC-001 — readiness 200) | да, после исправления |
| Порт занят | uvicorn выходит с кодом 3: `[Errno 98] error while attempting to bind` | да |
| Некорректный `.env` (`APP_ENV=prod`) | старт отклонён, код 1: «Ошибка конфигурации studyflow — APP_ENV: …» | да |
| Нет `SECRET_KEY` в production | старт отклонён, код 1: «… в production нужно задать SECRET_KEY …» | да |
| Неизвестный маршрут | 404 `{"detail": "Маршрут не найден", "code": "not_found"}` | да |
| Метод не поддерживается | 405 `{"detail": "…", "code": "method_not_allowed"}` | да |

## 6. Сопровождение

- `docs/MAINTENANCE.md` — регламент обновлений, качества, документации, инцидентов, ИИ, бэклог.
- `CHANGELOG.md` — по сообщениям коммитов, версии 0.1.0 … 1.0.0 = теги `lr5` … `lr8`.
- Настоящая неисправность: перенос файла базы SQLite → readiness 200 и тихое создание пустой
  базы после перезапуска. Найдена сценарием «БД недоступна», постмортем — `docs/incidents/INC-001-readiness-missing-db.md`.
- Агент в триаже бага — `docs/reviews/lr8-triage.md`: причина найдена и подтверждена падающим
  тестом, баг классифицирован как дефект постановки.
