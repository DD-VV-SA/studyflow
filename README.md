# studyflow — учебный трекер дедлайнов

Веб-приложение, в котором студент ведёт список дисциплин и учебных задач с дедлайнами,
отслеживает статус выполнения и видит сводку по срокам.

Проект делается по циклу лабораторных работ № 5–8 «Разработка ПО с использованием генеративных ИИ».

## Стек

- Бэкенд: Python 3.12, FastAPI, SQLAlchemy 2, Pydantic 2, SQLite
- Фронтенд: React 18, TypeScript, Vite
- Тесты: pytest, Vitest

## Быстрый старт

```bash
python -m venv .venv
.venv/Scripts/pip install -r requirements-dev.txt     # Windows
# .venv/bin/pip install -r requirements-dev.txt       # Linux/macOS
uvicorn backend.main:app --reload --port 8000
pytest -q
```

Правила работы с ИИ-агентом — в [AGENTS.md](AGENTS.md).
