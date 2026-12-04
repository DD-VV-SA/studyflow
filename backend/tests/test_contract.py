"""Контрактный тест: приложение отвечает так, как описано в docs/openapi.json.

Для каждой операции из спецификации:
- подставляем пример из спецификации и реальные id;
- проверяем, что код ответа описан в спецификации, а тело соответствует схеме;
- для ресурсов с id проверяем 404 на несуществующий id;
- для операций с телом проверяем 422 на некорректных данных.
"""

import json
import uuid
from pathlib import Path

import pytest
from jsonschema import Draft202012Validator
from openapi_spec_validator import validate

from backend.main import app

SPEC_PATH = Path(__file__).resolve().parents[2] / "docs" / "openapi.json"
SPEC = json.loads(SPEC_PATH.read_text(encoding="utf-8"))
OPERATIONS = [
    (path, method)
    for path, item in SPEC["paths"].items()
    for method in item
    if method in {"get", "post", "patch", "delete"}
]


def check_body(path: str, method: str, response) -> None:
    """Код ответа есть в спецификации, тело проходит по схеме."""
    documented = SPEC["paths"][path][method]["responses"]
    assert str(response.status_code) in documented, (
        f"{method.upper()} {path}: код {response.status_code} не описан в спецификации"
    )
    content = documented[str(response.status_code)].get("content")
    if content is None:
        assert response.content == b"", f"{method.upper()} {path}: ожидалось пустое тело"
        return
    schema = {**content["application/json"]["schema"], "components": SPEC["components"]}
    errors = sorted(Draft202012Validator(schema).iter_errors(response.json()), key=str)
    assert not errors, f"{method.upper()} {path}: тело не по схеме: {errors[0].message}"


def example_body(path: str, method: str, ids: dict) -> dict | None:
    """Пример тела из спецификации с реальным course_id."""
    request_body = SPEC["paths"][path][method].get("requestBody")
    if request_body is None:
        return None
    ref = request_body["content"]["application/json"]["schema"]["$ref"]
    example = dict(SPEC["components"]["schemas"][ref.split("/")[-1]]["examples"][0])
    if "course_id" in example:
        example["course_id"] = ids["course_with_task"]
    if method == "post" and path == "/api/courses":
        example["name"] = "Новая дисциплина для контракта"
    return example


@pytest.fixture
def ids(client) -> dict:
    """Дисциплина с одной задачей и пустая дисциплина (её можно удалять)."""
    course = client.post("/api/courses", json={"name": "Контракт"}).json()
    empty = client.post("/api/courses", json={"name": "Пустая"}).json()
    task = client.post("/api/tasks", json={"title": "Задача", "course_id": course["id"]}).json()
    return {"course_with_task": course["id"], "course_id": empty["id"], "task_id": task["id"]}


def test_spec_file_is_valid_openapi() -> None:
    validate(SPEC)


def test_spec_file_matches_application() -> None:
    """docs/openapi.json не устарел: совпадает с тем, что отдаёт приложение."""
    assert SPEC == app.openapi(), "Перевыгрузите спецификацию: python scripts/export_openapi.py"


@pytest.mark.parametrize(("path", "method"), OPERATIONS)
def test_operation_matches_spec(client, ids, path: str, method: str) -> None:
    url = path.format(**ids)
    response = client.request(method, url, json=example_body(path, method, ids))
    assert response.status_code < 300, f"{method.upper()} {url}: {response.text}"
    check_body(path, method, response)


@pytest.mark.parametrize(("path", "method"), [(p, m) for p, m in OPERATIONS if "{" in p])
def test_unknown_id_returns_404(client, ids, path: str, method: str) -> None:
    url = path.format(course_id=uuid.uuid4(), task_id=uuid.uuid4())
    # тело — валидный пример из спецификации, иначе 422 сработает раньше 404
    response = client.request(method, url, json=example_body(path, method, ids))
    assert response.status_code == 404
    assert response.json()["code"].endswith("_not_found")
    check_body(path, method, response)


@pytest.mark.parametrize(
    ("path", "method"), [(p, m) for p, m in OPERATIONS if m in {"post", "patch"}]
)
def test_invalid_body_returns_422(client, ids, path: str, method: str) -> None:
    url = path.format(**ids)
    response = client.request(method, url, json={"title": "", "name": ""})
    assert response.status_code == 422
    check_body(path, method, response)


def has_limit(path: str) -> bool:
    parameters = SPEC["paths"][path]["get"].get("parameters", [])
    return any(parameter["name"] == "limit" for parameter in parameters)


@pytest.mark.parametrize("path", [p for p, m in OPERATIONS if m == "get" and has_limit(p)])
def test_list_limit_over_100_returns_422(client, path: str) -> None:
    response = client.get(path, params={"limit": 101})
    assert response.status_code == 422
    assert response.json() == {
        "detail": "Поле «limit»: должно быть не больше 100",
        "code": "limit_invalid",
    }
