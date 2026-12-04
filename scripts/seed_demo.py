import httpx
from datetime import datetime, timedelta, UTC
c = httpx.Client(base_url="http://localhost:8000")
names = ["Базы данных", "Математический анализ", "Машинное обучение", "История"]
ids = {n: c.post("/api/courses", json={"name": n}).json()["id"] for n in names}
now = datetime.now(UTC).replace(minute=0, second=0, microsecond=0)
plan = [("Лабораторная 1: ER-диаграмма", "Базы данных", -2, "todo"),("Лабораторная 2: нормализация", "Базы данных", 3, "in_progress"),("Лабораторная 3: индексы", "Базы данных", 10, "todo"),("Курсовая: глава 1", "Базы данных", 20, "todo"),("Контрольная по рядам", "Математический анализ", 1, "todo"),("ДЗ: интегралы", "Математический анализ", -5, "done"),("Коллоквиум", "Математический анализ", 14, "todo"),("Лаба: градиентный бустинг", "Машинное обучение", 5, "in_progress"),("Лаба: нейросеть на NumPy", "Машинное обучение", 7, "todo"),("Реферат", "История", None, "todo")]
plan += [(f"Задача по практике {i+1}", "Машинное обучение", 30 + i, "todo") for i in range(15)]
for title, course, days, status in plan:
    body = {"title": title, "course_id": ids[course]}
    if days is not None: body["due_at"] = (now + timedelta(days=days)).isoformat()
    t = c.post("/api/tasks", json=body).json()
    if status != "todo": c.patch(f"/api/tasks/{t['id']}", json={"status": status})
print("seeded", c.get("/api/tasks").headers["x-total-count"])
