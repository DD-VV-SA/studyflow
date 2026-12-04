"""Доступ к таблице задач. Только запросы, без бизнес-правил."""

from datetime import datetime

from sqlalchemy import Select, func, select
from sqlalchemy.orm import Session

from backend.domain.models import Task


def get(session: Session, task_id: str) -> Task | None:
    return session.get(Task, task_id)


def _filtered(query: Select, course_id: str | None, status: str | None) -> Select:
    # параметры подставляет SQLAlchemy — никакой склейки строк
    if course_id is not None:
        query = query.where(Task.course_id == course_id)
    if status is not None:
        query = query.where(Task.status == status)
    return query


def list_tasks(
    session: Session, course_id: str | None, status: str | None, limit: int, offset: int
) -> list[Task]:
    """Сортировка FR-007: due_at по возрастанию, без срока — в конце, затем created_at и id."""
    query = _filtered(select(Task), course_id, status)
    query = query.order_by(Task.due_at.is_(None), Task.due_at, Task.created_at, Task.id)
    return list(session.scalars(query.limit(limit).offset(offset)))


def count_tasks(session: Session, course_id: str | None, status: str | None) -> int:
    query = _filtered(select(func.count()).select_from(Task), course_id, status)
    return session.scalar(query) or 0


def count_by_status(session: Session) -> dict[str, int]:
    """Число задач в каждом статусе одним запросом."""
    query = select(Task.status, func.count()).group_by(Task.status)
    return {status: count for status, count in session.execute(query).all()}


def count_overdue(session: Session, now: datetime) -> int:
    """Правило просрочки FR-013 на стороне SQL: срок строго раньше now и статус не done."""
    query = select(func.count()).select_from(Task).where(Task.due_at < now, Task.status != "done")
    return session.scalar(query) or 0


def list_upcoming(session: Session, now: datetime, limit: int) -> list[Task]:
    """Невыполненные задачи со сроком не раньше now, ближайшие первыми (FR-014)."""
    query = (
        select(Task)
        .where(Task.due_at >= now, Task.status != "done")
        .order_by(Task.due_at, Task.created_at, Task.id)
        .limit(limit)
    )
    return list(session.scalars(query))


def add(session: Session, task: Task) -> Task:
    session.add(task)
    session.flush()
    return task


def delete(session: Session, task: Task) -> None:
    session.delete(task)
    session.flush()
