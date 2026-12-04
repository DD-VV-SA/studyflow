"""HTTP-поведение, которое не видно на уровне сервисов: формат ошибок (FR-015),
заголовки списка, CORS, запрет неизвестных полей."""

import uuid

import pytest

from backend.service import task_service


def course_id(client) -> str:
    return client.post("/api/courses", json={"name": "Базы данных"}).json()["id"]


def test_unknown_route_returns_not_found_in_common_format(client):
    """FR-015: неизвестный маршрут — 404 not_found."""
    response = client.get("/api/unknown")
    assert response.status_code == 404
    assert response.json() == {"detail": "Маршрут не найден", "code": "not_found"}


def test_unsupported_method_returns_405_in_common_format(client):
    """FR-015: метод не поддерживается — 405 method_not_allowed."""
    response = client.put("/api/tasks")
    assert response.status_code == 405
    assert response.json()["code"] == "method_not_allowed"


def test_body_not_json_object_returns_validation_failed(client):
    """FR-015: тело не JSON-объект — 422 validation_failed."""
    response = client.post(
        "/api/courses", content="[1, 2]", headers={"Content-Type": "application/json"}
    )
    assert response.status_code == 422
    assert response.json()["code"] == "validation_failed"


def test_typo_in_field_name_is_rejected(client):
    """PATCH с опечаткой «stauts» раньше давал 200 и молча ничего не менял (найдено на ревью)."""
    task = client.post("/api/tasks", json={"title": "Лаба", "course_id": course_id(client)}).json()
    response = client.patch(f"/api/tasks/{task['id']}", json={"stauts": "done"})
    assert response.status_code == 422
    assert response.json() == {
        "detail": "Поле «stauts»: неизвестное поле",
        "code": "stauts_invalid",
    }


def test_list_has_total_count_header_visible_to_browser(client):
    """FR-007: X-Total-Count есть и открыт через CORS, иначе фронтенд его не прочитает."""
    response = client.get("/api/tasks", headers={"Origin": "http://localhost:5173"})
    assert response.headers["X-Total-Count"] == "0"
    assert "X-Total-Count" in response.headers["Access-Control-Expose-Headers"]


def test_cors_rejects_unknown_origin(client):
    response = client.get("/api/tasks", headers={"Origin": "http://evil.example"})
    assert "Access-Control-Allow-Origin" not in response.headers


@pytest.mark.parametrize("bad", ["abc", "123"])
def test_invalid_uuid_in_path_returns_field_error(client, bad):
    """FR-009: id не UUID — 422 task_id_invalid, а не 404 и не 500."""
    response = client.get(f"/api/tasks/{bad}")
    assert response.status_code == 422
    assert response.json()["code"] == "task_id_invalid"


def test_course_deleted_during_task_creation_is_not_500(client, monkeypatch):
    """Гонка: дисциплину удалили между проверкой и вставкой — 422, а не 500."""
    monkeypatch.setattr(task_service, "_check_course_exists", lambda *_: None)
    response = client.post("/api/tasks", json={"title": "Сирота", "course_id": str(uuid.uuid4())})
    assert response.status_code == 422
    assert response.json()["code"] == "course_id_invalid"
