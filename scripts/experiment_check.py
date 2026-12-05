"""Проверка по эталону для эксперимента ЛР6 (docs/experiment.md, «Проверка по эталону»).

Запуск из любой папки: python scripts/experiment_check.py <папка_проекта>
Берёт приложение из <папка>/backend/main.py, временную базу SQLite и 6 запросов из таблицы.
Данные кладутся через API (POST /api/courses, /api/tasks), а если таких эндпоинтов нет —
через модели SQLAlchemy проекта, столбцы подбираются по именам. Критерии — строго по PRD 1.1
(FR-005, FR-007, FR-008). Печатает JSON: сколько из 6 прошло и что вернул сервер.
"""

import importlib
import json
import os
import sys
import tempfile
import uuid
from datetime import UTC, datetime, timedelta

ROOT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
os.environ["DATABASE_URL"] = f"sqlite:///{os.path.join(tempfile.mkdtemp(), 'exp.db')}"
os.chdir(ROOT)
sys.path.insert(0, ROOT)

from fastapi.testclient import TestClient  # noqa: E402 — после настройки окружения
from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import DeclarativeBase, Session  # noqa: E402

NOW = datetime.now(UTC).replace(tzinfo=None)


def task_specs(c1, c2):
    """5 задач: у первой дисциплины 3 (одна done, одна без срока), у второй 2."""
    return [
        ("A", c1, NOW + timedelta(days=3), "todo"),
        ("B", c1, None, "todo"),
        ("C", c1, NOW + timedelta(days=1), "done"),
        ("D", c2, NOW + timedelta(days=2), "todo"),
        ("E", c2, NOW + timedelta(days=5), "in_progress"),
    ]


def seed_via_api(client):
    """Данные через API; None, если нужных эндпоинтов нет."""
    courses = [client.post("/api/courses", json={"name": n}) for n in ("Физика", "Химия")]
    if any(r.status_code not in (200, 201) for r in courses):
        return None
    c1, c2 = (r.json()["id"] for r in courses)
    for title, course_id, due, status in task_specs(c1, c2):
        body = {"title": title, "course_id": course_id}
        if due:
            body["due_at"] = due.isoformat()
        created = client.post("/api/tasks", json=body)
        if created.status_code not in (200, 201):
            return None
        if status != "todo":
            changed = client.patch(f"/api/tasks/{created.json()['id']}", json={"status": status})
            if changed.status_code != 200:
                return None
    return c1


def first(names, columns):
    return next((n for n in names if n in columns), None)


def seed_via_orm():
    """Данные через модели проекта: срабатывают их значения по умолчанию и события."""
    for module in ("backend.domain.models", "backend.models"):
        try:
            importlib.import_module(module)
        except ImportError:
            pass
    classes = {}
    for base in DeclarativeBase.__subclasses__():
        for mapper in base.registry.mappers:
            classes[mapper.class_.__tablename__] = mapper.class_
    task_cls = next((c for t, c in classes.items() if "task" in t), None)
    course_cls = next((c for t, c in classes.items() if "course" in t or "discipl" in t), None)
    if task_cls is None:
        raise SystemExit(
            json.dumps({"error": f"нет модели задачи: {list(classes)}"}, ensure_ascii=False)
        )
    columns = {c.name: c for c in task_cls.__table__.columns}
    title_col = first(("title", "name"), columns)
    due_col = next((n for n in columns if "due" in n or "deadline" in n), None)
    fk_col = next((n for n in columns if "course" in n or "discipl" in n), None)
    with Session(create_engine(os.environ["DATABASE_URL"])) as session:
        if course_cls is not None:
            course_columns = {c.name for c in course_cls.__table__.columns}
            name_col = first(("name", "title"), course_columns)
            courses = [course_cls(**{name_col: n}) for n in ("Физика", "Химия")]
            session.add_all(courses)
            session.flush()
            c1, c2 = courses[0].id, courses[1].id
        elif fk_col and any(k in str(columns[fk_col].type).upper() for k in ("CHAR", "UUID")):
            c1, c2 = str(uuid.uuid4()), str(uuid.uuid4())
        else:
            c1, c2 = 1, 2
        for title, course_id, due, status in task_specs(c1, c2):
            values = {title_col: title}
            if fk_col:
                values[fk_col] = course_id
            if due_col:
                values[due_col] = due
            if "status" in columns:
                values["status"] = status
            session.add(task_cls(**values))
        session.commit()
    return c1


def fetch(client, url):
    response = client.get(url)
    try:
        body = response.json()
    except ValueError:
        body = None
    items = (
        body if isinstance(body, list) else body.get("items") if isinstance(body, dict) else None
    )
    titles = [i.get("title") or i.get("name") for i in items or []]
    return response, body, items, titles


def short(body):
    return json.dumps(body, ensure_ascii=False)[:100]


def main():
    app = importlib.import_module("backend.main").app
    results = {}
    with TestClient(app) as client:
        seeded = "API"
        c1 = seed_via_api(client)
        if c1 is None:
            seeded, c1 = "ORM", seed_via_orm()

        r, _, _, t = fetch(client, f"/api/tasks?course_id={c1}")
        total = r.headers.get("x-total-count")
        results[1] = (
            r.status_code == 200 and sorted(t) == ["A", "B", "C"] and total == "3",
            f"{r.status_code}, {t}, X-Total-Count={total}",
        )
        r, _, _, t = fetch(client, "/api/tasks?status=done")
        results[2] = (r.status_code == 200 and t == ["C"], f"{r.status_code}, {t}")
        r, _, _, t = fetch(client, "/api/tasks")
        results[3] = (
            r.status_code == 200 and len(t) == 5 and t[-1] == "B",
            f"{r.status_code}, порядок {t}",
        )
        for n, query, code in (
            (4, "limit=101", "limit_invalid"),
            (5, "status=bad", "status_invalid"),
        ):
            r, body, _, _ = fetch(client, f"/api/tasks?{query}")
            got = body.get("code") if isinstance(body, dict) else None
            results[n] = (r.status_code == 422 and got == code, f"{r.status_code}, {short(body)}")
        r, body, items, _ = fetch(client, "/api/tasks?offset=1000")
        results[6] = (r.status_code == 200 and items == [], f"{r.status_code}, {short(body)}")

    print(
        json.dumps(
            {
                "seeded_via": seeded,
                "passed": sum(ok for ok, _ in results.values()),
                "checks": {n: {"ok": ok, "got": got} for n, (ok, got) in sorted(results.items())},
            },
            ensure_ascii=False,
            indent=1,
        )
    )


if __name__ == "__main__":
    main()
