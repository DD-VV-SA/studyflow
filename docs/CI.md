# CI studyflow

## Что проверяется

| Шаг | Команда | Где | Зачем |
|---|---|---|---|
| Линтер бэкенда | `ruff check .`, `ruff format --check .` | `backend` job | ошибки, неиспользуемый код, единый стиль |
| Тесты бэкенда | `pytest --cov=backend` | `backend` | 100 тестов: сервисы, HTTP, health, конфигурация |
| Контракт | `pytest backend/tests/test_contract.py` | `backend` | реализация совпадает с `docs/openapi.json` |
| Валидация OpenAPI | `python -m openapi_spec_validator docs/openapi.json` | `backend` | спецификация корректна для генерации типов |
| Линтер фронтенда | `npm run lint` | `frontend` | ESLint + правила хуков React |
| Типы фронтенда | `npx tsc --noEmit` | `frontend` | несовпадение типов с API видно здесь |
| Тесты фронтенда | `npm test -- --run` | `frontend` | 35 тестов компонентов и экранов |
| Контраст | `node scripts/contrast-check.mjs` | `frontend` | токены не опустились ниже WCAG AA |
| Сборка | `npm run build`, `docker build` | `frontend`, `build` | проект собирается так же, как в production |
| Smoke контейнера | `bash scripts/smoke.sh` | `build` | собранный образ реально работает |
| Защита от ключа по умолчанию | контейнер без `SECRET_KEY` | `build` | production не стартует без секрета |

Артефакты: `openapi.json` и `coverage.xml` (job `backend`).

## Как запустить локально

Перед каждым коммитом — один скрипт, тот же набор, что в CI:

```bash
source .venv/bin/activate        # Windows: .venv\Scripts\activate
bash scripts/check.sh
```

Дополнительно, когда меняли развёртывание:

```bash
SECRET_KEY=любой-длинный-ключ docker compose up -d --build
bash scripts/smoke.sh http://localhost:8000      # бэкенд напрямую
bash scripts/smoke.sh http://localhost:8080      # через nginx фронтенда
PYTHON=.venv/bin/python bash scripts/failure-scenarios.sh   # 6 сценариев сбоев
```

Проверка синтаксиса самого `ci.yml` (если менялся): `pip install actionlint-py && actionlint`.

## Как расширить

- Новая проверка сначала добавляется в `scripts/check.sh` и проходит локально, потом — шагом в `ci.yml`.
- Медленные проверки (например, `scripts/manual-scenarios.cjs` в браузере) — в отдельный job
  с `on: schedule`, чтобы не тормозить каждый push.

## Что делать при падении

1. Открыть лог упавшего шага, найти первую ошибку.
2. Повторить ту же команду локально (таблица выше).
3. Падает и локально — это дефект кода: исправить, добавить тест, если его не было.
4. Локально проходит, в CI нет — дело в окружении: версия Python или Node, кэш, пути.
   Сравнить версии (`python --version`, `node --version`) с `ci.yml`.
5. Тест не правится, чтобы стать зелёным: правится причина.

## Доступность в РФ и план Б

GitHub Actions из России работает, но с ограничениями по скорости, лимитам и загрузке образов
Docker Hub. План Б: обязательный локальный прогон `bash scripts/check.sh` перед каждым коммитом
и любой локальный CI (GitLab CI в своей инсталляции, Jenkins, TeamCity) с теми же шагами.
В этой работе `ci.yml` проверен `actionlint`, а все его шаги выполнены локально (см. отчёт).
