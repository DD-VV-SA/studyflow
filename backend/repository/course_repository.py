"""Доступ к таблице дисциплин. Только запросы, без бизнес-правил."""

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from backend.domain.models import Course, Task


def get(session: Session, course_id: str) -> Course | None:
    return session.get(Course, course_id)


def get_by_key(session: Session, name_key: str) -> Course | None:
    return session.scalar(select(Course).where(Course.name_key == name_key))


def count_all(session: Session) -> int:
    return session.scalar(select(func.count()).select_from(Course)) or 0


def list_with_task_counts(session: Session, limit: int, offset: int) -> list[tuple[Course, int]]:
    """Дисциплины с числом задач одним запросом (без N+1), по названию без учёта регистра."""
    task_count = func.count(Task.id)
    query = (
        select(Course, task_count)
        .outerjoin(Task, Task.course_id == Course.id)
        .group_by(Course.id)
        .order_by(Course.name_key, Course.id)
        .limit(limit)
        .offset(offset)
    )
    return [(course, count) for course, count in session.execute(query).all()]


def count_tasks(session: Session, course_id: str) -> int:
    query = select(func.count()).select_from(Task).where(Task.course_id == course_id)
    return session.scalar(query) or 0


def add(session: Session, course: Course) -> Course:
    session.add(course)
    session.flush()  # чтобы получить id и поймать нарушение уникальности сразу
    return course


def update(session: Session, course: Course) -> Course:
    session.flush()  # изменения уже в объекте; flush проверит уникальность name_key
    return course


def delete(session: Session, course: Course) -> None:
    session.delete(course)
    session.flush()
