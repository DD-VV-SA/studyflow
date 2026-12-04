"""Базовый класс моделей и общие помощники для id и времени."""

import uuid
from datetime import UTC, datetime

from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    """Базовый класс всех таблиц."""


def new_id() -> str:
    """UUID v4 строкой — так его удобно хранить в SQLite."""
    return str(uuid.uuid4())


def utc_now() -> datetime:
    """Текущее время в UTC без tzinfo: SQLite не хранит часовой пояс, поэтому всё храним в UTC."""
    return datetime.now(UTC).replace(tzinfo=None)
