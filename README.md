# studyflow — учебный трекер дедлайнов

[![CI](https://github.com/DD-VV-SA/studyflow/actions/workflows/ci.yml/badge.svg)](https://github.com/DD-VV-SA/studyflow/actions/workflows/ci.yml)

Веб-приложение, в котором студент ведёт дисциплины и учебные задачи с дедлайнами,
отслеживает статус выполнения и видит сводку по срокам. Сквозной проект лабораторных
работ № 5–8 «Разработка ПО с использованием генеративных ИИ» (OpenCode).

| | |
|---|---|
| Бэкенд | Python 3.12, FastAPI, SQLAlchemy 2, Pydantic 2, SQLite |
| Фронтенд | React 18, TypeScript (strict), Vite |
| Тесты | pytest (100), Vitest + Testing Library (35), контрактный тест по OpenAPI |
| Развёртывание | Docker (multi-stage, non-root), Docker Compose, nginx |

## Запуск для разработки

```bash
python -m venv .venv
.venv\Scripts\pip install -r requirements-dev.txt     # Windows
# .venv/bin/pip install -r requirements-dev.txt       # Linux/macOS
cp .env.example .env
uvicorn backend.main:app --reload --port 8000          # http://localhost:8000/docs

cd frontend
npm install
npm run dev                                            # http://localhost:5173
```

Демо-данные: `python scripts/seed_demo.py` (при запущенном бэкенде).

## Запуск в Docker

```bash
# Linux/macOS/WSL; в PowerShell: $env:SECRET_KEY="длинный-случайный-ключ"
export SECRET_KEY=длинный-случайный-ключ
docker compose up -d --build
```

- приложение: http://localhost:8080 (nginx отдаёт фронтенд и проксирует `/api`);
- API напрямую: http://localhost:8000/docs;
- без `SECRET_KEY` compose не запустится — это защита от ключа по умолчанию;
- данные — в томе `studyflow-data` (`docker compose down -v` удалит их).

## Проверки

```bash
bash scripts/check.sh                                   # то же, что CI: линтеры, типы, тесты, контракт
bash scripts/smoke.sh http://localhost:8000             # smoke развёрнутого приложения
PYTHON=.venv/bin/python bash scripts/failure-scenarios.sh   # 6 сценариев сбоев
node scripts/contrast-check.mjs                         # контраст дизайн-токенов (WCAG AA)
python scripts/export_openapi.py                        # перевыгрузить docs/openapi.json после изменения API
cd frontend && npm run gen:api                          # перегенерировать типы фронтенда из OpenAPI
```

## Документация

| Файл | Что внутри |
|---|---|
| [AGENTS.md](AGENTS.md) | правила проекта для ИИ-агента |
| [docs/PRD.md](docs/PRD.md) | требования: 16 FR с критериями приёмки |
| [docs/API.md](docs/API.md), [docs/openapi.json](docs/openapi.json) | спецификация API |
| [docs/SCREENS.md](docs/SCREENS.md) | экраны, макеты, состояния |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/adr/](docs/adr/) | архитектура и решения |
| [docs/traceability.md](docs/traceability.md) | требование → код → тест |
| [docs/prompts.md](docs/prompts.md) | журнал промптов по всем ЛР и сеансы OpenCode |
| [docs/Отчёт_ЛР5-8.md](docs/Отчёт_ЛР5-8.md) | отчёт по ЛР 5–8 по шаблону курса |
| [docs/experiment.md](docs/experiment.md) | эксперимент ЛР6 «с требованиями и без» |
| [docs/reviews/](docs/reviews/) | ревью, аудит, ручные сценарии, отчёты ЛР7–ЛР8 |
| [docs/CI.md](docs/CI.md), [docs/MAINTENANCE.md](docs/MAINTENANCE.md) | CI и сопровождение |
| [docs/incidents/](docs/incidents/) | постмортемы |
| [CHANGELOG.md](CHANGELOG.md) | история версий |
