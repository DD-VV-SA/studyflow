"""Бизнес-логика задач (FR-005 – FR-012)."""

from datetime import datetime
from uuid import UUID

from sqlalchemy.orm import Session

from backend.domain.models import Task
from backend.domain.models.base import utc_now
from backend.errors import NotFoundError, ValidationFailedError
from backend.repository import course_repository, task_repository
from backend.schemas.task import TaskCreate, TaskOut, TaskStatus, TaskUpdate
from backend.service.pagination import check_page
from backend.service.transaction import transaction


def _to_db_time(value: datetime | None) -> datetime | None:
    """В SQLite храним UTC без tzinfo (схемы уже привели дату к UTC)."""
    return value.replace(tzinfo=None) if value is not None else None


def _check_course_exists(session: Session, course_id: UUID) -> None:
    if course_repository.get(session, str(course_id)) is None:
        raise ValidationFailedError("Поле «course_id»: такой дисциплины нет", "course_id_invalid")


def _get_or_404(session: Session, task_id: UUID) -> Task:
    task = task_repository.get(session, str(task_id))
    if task is None:
        raise NotFoundError("Задача не найдена", "task_not_found")
    return task


def list_tasks(
    session: Session,
    course_id: UUID | None,
    status: TaskStatus | None,
    limit: int,
    offset: int,
) -> tuple[list[TaskOut], int]:
    """FR-005, FR-007, FR-008: фильтры, сортировка по сроку и пагинация."""
    check_page(limit, offset)
    course = str(course_id) if course_id is not None else None
    status_value = status.value if status is not None else None
    tasks = task_repository.list_tasks(session, course, status_value, limit, offset)
    total = task_repository.count_tasks(session, course, status_value)
    return [TaskOut.model_validate(task) for task in tasks], total


def create_task(session: Session, data: TaskCreate) -> TaskOut:
    """FR-006: создать задачу в существующей дисциплине, статус по умолчанию todo."""
    with transaction(session):
        _check_course_exists(session, data.course_id)
        task = Task(
            course_id=str(data.course_id),
            title=data.title,
            description=data.description,
            due_at=_to_db_time(data.due_at),
            status=TaskStatus.todo.value,
        )
        task_repository.add(session, task)
    return TaskOut.model_validate(task)


def update_task(session: Session, task_id: UUID, data: TaskUpdate) -> TaskOut:
    """FR-010, FR-011: частичное изменение; пустое тело — задача не меняется."""
    changes = data.model_dump(exclude_unset=True)
    with transaction(session):
        task = _get_or_404(session, task_id)
        if not changes:
            return TaskOut.model_validate(task)
        if "course_id" in changes:
            _check_course_exists(session, changes["course_id"])
            changes["course_id"] = str(changes["course_id"])
        if "due_at" in changes:
            changes["due_at"] = _to_db_time(changes["due_at"])
        if "status" in changes:
            changes["status"] = changes["status"].value
        for field, value in changes.items():
            setattr(task, field, value)
        task.updated_at = utc_now()
    return TaskOut.model_validate(task)


def delete_task(session: Session, task_id: UUID) -> None:
    """FR-012: удалить задачу; повторно — 404."""
    with transaction(session):
        task_repository.delete(session, _get_or_404(session, task_id))
