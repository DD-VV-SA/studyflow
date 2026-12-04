"""Подключение к SQLite и выдача сессий SQLAlchemy."""

import logging
from collections.abc import Iterator
from pathlib import Path

from sqlalchemy import Engine, create_engine, event, text
from sqlalchemy.orm import Session, sessionmaker

from backend.config import settings
from backend.domain.models import Base


def make_engine(url: str) -> Engine:
    """Создаёт движок SQLite с включённой проверкой внешних ключей."""
    engine = create_engine(url, connect_args={"check_same_thread": False})

    # SQLite по умолчанию НЕ проверяет внешние ключи — без этого RESTRICT не работает
    @event.listens_for(engine, "connect")
    def _enable_foreign_keys(dbapi_connection, _record) -> None:
        dbapi_connection.execute("PRAGMA foreign_keys=ON")

    return engine


engine = make_engine(settings.database_url)
logger = logging.getLogger("studyflow")


def sqlite_file(target: Engine) -> Path | None:
    """Путь к файлу SQLite или None, если база не файловая (память, другая СУБД)."""
    url = target.url
    if url.get_backend_name() != "sqlite" or url.database in (None, "", ":memory:"):
        return None
    return Path(url.database)


SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def create_tables(target: Engine = engine) -> None:
    """Создаёт таблицы по моделям (миграций в проекте нет, см. AGENTS.md).

    SQLite молча создаёт пустой файл, если базы нет по указанному пути. Это нормально при
    первом запуске, но после переноса тома или опечатки в DATABASE_URL выглядит как «пропали
    все данные» (INC-001) — поэтому громко пишем об этом в лог.
    """
    path = sqlite_file(target)
    if path is not None and not path.exists():
        logger.warning("Файл базы %s не найден — создаётся новая пустая база", path)
    Base.metadata.create_all(target)


def get_engine() -> Engine:
    """Зависимость FastAPI: движок базы (в тестах подменяется тестовым)."""
    return engine


def check_database(target: Engine) -> bool:
    """Для readiness: файл базы на месте и запрос к ней выполняется.

    Одного SELECT 1 мало (INC-001): если файл перенесли или удалили, уже открытое соединение
    продолжает работать со старым файлом, а после перезапуска приложение создаст пустую базу.
    """
    path = sqlite_file(target)
    if path is not None and not path.exists():
        return False
    try:
        with target.connect() as connection:
            connection.execute(text("SELECT 1"))
        return True
    except Exception:  # любая ошибка подключения = база не готова
        return False


def get_session() -> Iterator[Session]:
    """Зависимость FastAPI: одна сессия на запрос."""
    with SessionLocal() as session:
        yield session
