"""Роутер /api/courses (FR-001 – FR-004)."""

from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session

from backend.api.responses import TOTAL_COUNT_HEADER, error_responses
from backend.database import get_session
from backend.schemas.course import CourseCreate, CourseOut, CourseUpdate
from backend.service import course_service
from backend.service.pagination import DEFAULT_LIMIT, MAX_LIMIT

router = APIRouter(prefix="/courses", tags=["Дисциплины"])


@router.get(
    "",
    response_model=list[CourseOut],
    summary="Список дисциплин",
    description="FR-002. Дисциплины по названию без учёта регистра, с числом задач.",
    responses={200: {"headers": TOTAL_COUNT_HEADER}, **error_responses(422)},
)
def list_courses(
    response: Response,
    limit: int = Query(DEFAULT_LIMIT, ge=1, le=MAX_LIMIT, description="Сколько записей вернуть"),
    offset: int = Query(0, ge=0, description="Сколько записей пропустить"),
    session: Session = Depends(get_session),
) -> list[CourseOut]:
    """FR-002."""
    courses, total = course_service.list_courses(session, limit, offset)
    response.headers["X-Total-Count"] = str(total)
    return courses


@router.post(
    "",
    response_model=CourseOut,
    status_code=201,
    summary="Создать дисциплину",
    description="FR-001. Название 1–100 символов, уникально без учёта регистра.",
    responses=error_responses(409, 422),
)
def create_course(data: CourseCreate, session: Session = Depends(get_session)) -> CourseOut:
    """FR-001."""
    return course_service.create_course(session, data)


@router.patch(
    "/{course_id}",
    response_model=CourseOut,
    summary="Переименовать дисциплину",
    description="FR-003. Правила названия как при создании; занятое название — 409.",
    responses=error_responses(404, 409, 422),
)
def rename_course(
    course_id: UUID, data: CourseUpdate, session: Session = Depends(get_session)
) -> CourseOut:
    """FR-003."""
    return course_service.rename_course(session, course_id, data)


@router.delete(
    "/{course_id}",
    status_code=204,
    response_class=Response,
    summary="Удалить дисциплину",
    description="FR-004. Дисциплину с задачами удалить нельзя — 409.",
    responses=error_responses(404, 409, 422),
)
def delete_course(course_id: UUID, session: Session = Depends(get_session)) -> Response:
    """FR-004."""
    course_service.delete_course(session, course_id)
    return Response(status_code=204)
