"""Бизнес-логика задач (FR-005 – FR-013)."""

from datetime import datetime
from uuid import UUID

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from backend.domain.models import Task
from backend.domain.models.base import utc_now
from backend.errors import NotFoundError, ValidationFailedError
from backend.repository import course_repository, task_repository
from backend.schemas.task import TaskCreate, TaskOut, TaskStatus, TaskUpdate
from backend.service.pagination import check_page
from backend.service.transaction import transaction


def is_overdue(task: Task, now: datetime) -> bool:
    """FR-013: просрочена, если срок строго раньше now и задача не выполнена."""
    return task.due_at is not None and task.status != TaskStatus.done and task.due_at < now


def to_out(task: Task, now: datetime) -> TaskOut:
    """Задача для ответа API вместе с вычисленным признаком просрочки."""
    return TaskOut(
        id=task.id,
        course_id=task.course_id,
        title=task.title,
        description=task.description,
        status=task.status,
        due_at=task.due_at,
        is_overdue=is_overdue(task, now),
        created_at=task.created_at,
        updated_at=task.updated_at,
    )


def _to_db_time(value: datetime | None) -> datetime | None:
    """В SQLite храним UTC без tzinfo (схемы уже привели дату к UTC)."""
    return value.replace(tzinfo=None) if value is not None else None


def _course_missing() -> ValidationFailedError:
    return ValidationFailedError("Поле «course_id»: такой дисциплины нет", "course_id_invalid")


def _check_course_exists(session: Session, course_id: UUID) -> None:
    if course_repository.get(session, str(course_id)) is None:
        raise _course_missing()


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
    now = utc_now()
    return [to_out(task, now) for task in tasks], total


def get_task(session: Session, task_id: UUID) -> TaskOut:
    """FR-009: одна задача; нет такой — 404."""
    return to_out(_get_or_404(session, task_id), utc_now())


def create_task(session: Session, data: TaskCreate) -> TaskOut:
    """FR-006: создать задачу в существующей дисциплине, статус по умолчанию todo.

    Срок в прошлом допустим (PRD 1.1) — задача сразу будет просроченной.
    """
    try:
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
    except IntegrityError as error:
        # дисциплину удалили между проверкой и вставкой — внешний ключ не даст создать «сироту»
        raise _course_missing() from error
    return to_out(task, utc_now())


def update_task(session: Session, task_id: UUID, data: TaskUpdate) -> TaskOut:
    """FR-010, FR-011: частичное изменение; пустое тело — задача не меняется."""
    changes = data.model_dump(exclude_unset=True)
    with transaction(session):
        task = _get_or_404(session, task_id)
        if changes:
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
    return to_out(task, utc_now())


def delete_task(session: Session, task_id: UUID) -> None:
    """FR-012: удалить задачу; повторно — 404."""
    with transaction(session):
        task_repository.delete(session, _get_or_404(session, task_id))
