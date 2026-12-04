"""Транзакция на уровне сервиса."""

from collections.abc import Iterator
from contextlib import contextmanager

from sqlalchemy.orm import Session


@contextmanager
def transaction(session: Session) -> Iterator[None]:
    """Фиксирует изменения при успехе и откатывает при любой ошибке.

    Почему не session.begin(): сессия SQLAlchemy сама начинает транзакцию при первом чтении,
    и повторный begin() падает с InvalidRequestError («A transaction is already begun»).
    """
    try:
        yield
        session.commit()
    except Exception:
        session.rollback()
        raise
