"""Бизнес-логика дисциплин (FR-001 – FR-004)."""

from uuid import UUID

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from backend.domain.models import Course
from backend.errors import ConflictError, NotFoundError
from backend.repository import course_repository
from backend.schemas.course import CourseCreate, CourseOut, CourseUpdate
from backend.service.pagination import check_page
from backend.service.transaction import transaction


def _to_out(course: Course, task_count: int) -> CourseOut:
    return CourseOut(
        id=course.id, name=course.name, task_count=task_count, created_at=course.created_at
    )


def _name_key(name: str) -> str:
    """Ключ уникальности: без пробелов по краям и без учёта регистра (PRD 1.1, FR-001)."""
    return name.strip().casefold()


def _taken_error() -> ConflictError:
    return ConflictError("Дисциплина с таким названием уже есть", "course_name_taken")


def list_courses(session: Session, limit: int, offset: int) -> tuple[list[CourseOut], int]:
    """FR-002: дисциплины по названию с числом задач и общим количеством."""
    check_page(limit, offset)
    rows = course_repository.list_with_task_counts(session, limit, offset)
    return [_to_out(course, count) for course, count in rows], course_repository.count_all(session)


def create_course(session: Session, data: CourseCreate) -> CourseOut:
    """FR-001: создать дисциплину; одинаковое название — 409."""
    key = _name_key(data.name)
    try:
        with transaction(session):
            if course_repository.get_by_key(session, key) is not None:
                raise _taken_error()
            course = course_repository.add(session, Course(name=data.name, name_key=key))
    except IntegrityError as error:  # два одинаковых запроса одновременно
        raise _taken_error() from error
    return _to_out(course, 0)


def _get_or_404(session: Session, course_id: UUID) -> Course:
    course = course_repository.get(session, str(course_id))
    if course is None:
        raise NotFoundError("Дисциплина не найдена", "course_not_found")
    return course


def rename_course(session: Session, course_id: UUID, data: CourseUpdate) -> CourseOut:
    """FR-003: переименовать; занятое другой дисциплиной название — 409."""
    key = _name_key(data.name)
    try:
        with transaction(session):
            course = _get_or_404(session, course_id)
            owner = course_repository.get_by_key(session, key)
            # смена только регистра своего же названия — не конфликт
            if owner is not None and owner.id != course.id:
                raise _taken_error()
            course.name, course.name_key = data.name, key
            course_repository.update(session, course)
    except IntegrityError as error:
        raise _taken_error() from error
    return _to_out(course, course_repository.count_tasks(session, course.id))


def delete_course(session: Session, course_id: UUID) -> None:
    """FR-004: удалить дисциплину без задач; с задачами — 409."""
    with transaction(session):
        course = _get_or_404(session, course_id)
        if course_repository.count_tasks(session, course.id) > 0:
            raise ConflictError(
                "Нельзя удалить дисциплину, пока у неё есть задачи", "course_has_tasks"
            )
        course_repository.delete(session, course)
