"""Подключение к SQLite и выдача сессий SQLAlchemy."""

from collections.abc import Iterator

from sqlalchemy import Engine, create_engine, event
from sqlalchemy.orm import Session, sessionmaker

from backend.config import DATABASE_URL
from backend.domain.models import Base


def make_engine(url: str) -> Engine:
    """Создаёт движок SQLite с включённой проверкой внешних ключей."""
    engine = create_engine(url, connect_args={"check_same_thread": False})

    # SQLite по умолчанию НЕ проверяет внешние ключи — без этого RESTRICT не работает
    @event.listens_for(engine, "connect")
    def _enable_foreign_keys(dbapi_connection, _record) -> None:
        dbapi_connection.execute("PRAGMA foreign_keys=ON")

    return engine


engine = make_engine(DATABASE_URL)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def create_tables(target: Engine = engine) -> None:
    """Создаёт таблицы по моделям (миграций в проекте нет, см. AGENTS.md)."""
    Base.metadata.create_all(target)


def get_session() -> Iterator[Session]:
    """Зависимость FastAPI: одна сессия на запрос."""
    with SessionLocal() as session:
        yield session
