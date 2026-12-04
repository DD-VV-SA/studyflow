"""Демо-данные для ручной проверки: 4 дисциплины и 25 задач. Бэкенд должен работать на :8000.

Запуск из корня проекта (лучше на пустой базе): python scripts/seed_demo.py
"""

from datetime import UTC, datetime, timedelta

import httpx

API = "http://localhost:8000"

# (название, дисциплина, срок в днях от сегодня или None, статус)
TASKS = [
    ("Лабораторная 1: ER-диаграмма", "Базы данных", -2, "todo"),
    ("Лабораторная 2: нормализация", "Базы данных", 3, "in_progress"),
    ("Лабораторная 3: индексы", "Базы данных", 10, "todo"),
    ("Курсовая: глава 1", "Базы данных", 20, "todo"),
    ("Контрольная по рядам", "Математический анализ", 1, "todo"),
    ("ДЗ: интегралы", "Математический анализ", -5, "done"),
    ("Коллоквиум", "Математический анализ", 14, "todo"),
    ("Лаба: градиентный бустинг", "Машинное обучение", 5, "in_progress"),
    ("Лаба: нейросеть на NumPy", "Машинное обучение", 7, "todo"),
    ("Реферат", "История", None, "todo"),
] + [(f"Задача по практике {i + 1}", "Машинное обучение", 30 + i, "todo") for i in range(15)]


def main() -> None:
    client = httpx.Client(base_url=API)
    names = sorted({course for _, course, _, _ in TASKS})
    ids = {name: client.post("/api/courses", json={"name": name}).json()["id"] for name in names}
    now = datetime.now(UTC).replace(minute=0, second=0, microsecond=0)

    for title, course, days, status in TASKS:
        body = {"title": title, "course_id": ids[course]}
        if days is not None:
            body["due_at"] = (now + timedelta(days=days)).isoformat()
        task = client.post("/api/tasks", json=body).json()
        if status != "todo":
            client.patch(f"/api/tasks/{task['id']}", json={"status": status})

    print("Создано задач:", client.get("/api/tasks").headers["X-Total-Count"])


if __name__ == "__main__":
    main()
