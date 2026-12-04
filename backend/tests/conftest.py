"""Общие фикстуры: отдельная база SQLite во временной папке на каждый тест."""

from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session, sessionmaker

from backend.database import create_tables, get_engine, get_session, make_engine
from backend.main import app


@pytest.fixture
def session_factory(tmp_path) -> sessionmaker:
    """Настоящая SQLite в файле — моки репозитория не поймали бы ошибки в SQL."""
    engine = make_engine(f"sqlite:///{tmp_path / 'test.db'}")
    create_tables(engine)
    yield sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    engine.dispose()


@pytest.fixture
def session(session_factory) -> Iterator[Session]:
    with session_factory() as db:
        yield db


@pytest.fixture
def client(session_factory) -> Iterator[TestClient]:
    """HTTP-клиент к приложению, которое работает с тестовой базой."""

    def _test_session() -> Iterator[Session]:
        with session_factory() as db:
            yield db

    app.dependency_overrides[get_session] = _test_session
    app.dependency_overrides[get_engine] = lambda: session_factory.kw["bind"]
    yield TestClient(app)
    app.dependency_overrides.clear()
