"""Health-check, X-Request-ID и логи без персональных данных (ЛР8, часть 2)."""

import logging
import sys

from backend.api import health


def test_liveness_does_not_touch_database(client, monkeypatch):
    def broken() -> bool:
        raise AssertionError("liveness не должен обращаться к базе")

    monkeypatch.setattr(health, "check_database", broken)
    body = client.get("/api/health").json()
    assert body["status"] == "ok"
    assert set(body) == {"status", "version", "uptime_seconds", "timestamp"}


def test_readiness_ok_when_database_available(client):
    response = client.get("/api/health/ready")
    assert (response.status_code, response.json()) == (200, {"status": "ok", "database": "ok"})


def test_readiness_returns_503_when_database_file_is_missing(client, session_factory, tmp_path):
    """INC-001: файл базы пропал, а readiness отвечал ok по уже открытому соединению."""
    assert client.get("/api/health/ready").status_code == 200
    if sys.platform == "win32":
        # Windows не даёт переместить открытый файл — сначала закрываем соединения пула.
        # На Linux и в CI соединение остаётся открытым, как в самом инциденте.
        session_factory.kw["bind"].dispose()
    (tmp_path / "test.db").rename(tmp_path / "moved.db")
    response = client.get("/api/health/ready")
    assert response.status_code == 503
    assert response.json() == {"status": "degraded", "database": "error"}


def test_readiness_returns_503_not_500_when_database_down(client, monkeypatch):
    monkeypatch.setattr(health, "check_database", lambda _engine: False)
    response = client.get("/api/health/ready")
    assert response.status_code == 503
    assert response.json() == {"status": "degraded", "database": "error"}


def test_request_id_is_generated_and_returned(client):
    first = client.get("/api/health").headers["X-Request-ID"]
    second = client.get("/api/health").headers["X-Request-ID"]
    assert len(first) == 36 and first != second  # UUID, у каждого запроса свой


def test_client_request_id_is_kept_if_safe(client):
    response = client.get("/api/health", headers={"X-Request-ID": "abc-123"})
    assert response.headers["X-Request-ID"] == "abc-123"


def test_unsafe_request_id_is_replaced(client):
    """Перевод строки в заголовке позволил бы подделать запись в логе."""
    response = client.get("/api/health", headers={"X-Request-ID": "x" * 100})
    assert response.headers["X-Request-ID"] != "x" * 100


def test_request_log_has_no_personal_data(client, caplog):
    """Тело запроса с ФИО и почтой не попадает в лог, а request_id попадает."""
    caplog.set_level(logging.INFO, logger="studyflow")
    logging.getLogger("studyflow").addHandler(caplog.handler)
    course = client.post("/api/courses", json={"name": "Иван Петров, ivan@example.com"})
    log = "\n".join(
        f"{r.getMessage()} {getattr(r, 'path', '')} {getattr(r, 'request_id', '')}"
        for r in caplog.records
    )
    assert "ivan@example.com" not in log and "Иван Петров" not in log
    assert course.headers["X-Request-ID"] in log
