"""Роутер /api/tasks (FR-005 – FR-012)."""

from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session

from backend.api.responses import TOTAL_COUNT_HEADER, error_responses
from backend.database import get_session
from backend.schemas.task import TaskCreate, TaskOut, TaskStatus, TaskUpdate
from backend.service import task_service
from backend.service.pagination import DEFAULT_LIMIT, MAX_LIMIT

router = APIRouter(prefix="/tasks", tags=["Задачи"])


@router.get(
    "",
    response_model=list[TaskOut],
    summary="Список задач",
    description=(
        "FR-005, FR-007, FR-008. Фильтры по дисциплине и статусу, сортировка по сроку "
        "(без срока — в конце), пагинация limit/offset."
    ),
    responses={200: {"headers": TOTAL_COUNT_HEADER}, **error_responses(422)},
)
def list_tasks(
    response: Response,
    course_id: UUID | None = Query(None, description="Только задачи этой дисциплины"),
    status: TaskStatus | None = Query(None, description="Только задачи с этим статусом"),
    limit: int = Query(DEFAULT_LIMIT, ge=1, le=MAX_LIMIT, description="Сколько записей вернуть"),
    offset: int = Query(0, ge=0, description="Сколько записей пропустить"),
    session: Session = Depends(get_session),
) -> list[TaskOut]:
    """FR-005, FR-007, FR-008."""
    tasks, total = task_service.list_tasks(session, course_id, status, limit, offset)
    response.headers["X-Total-Count"] = str(total)
    return tasks


@router.post(
    "",
    response_model=TaskOut,
    status_code=201,
    summary="Создать задачу",
    description="FR-006. Обязательны title и course_id; статус по умолчанию todo.",
    responses=error_responses(422),
)
def create_task(data: TaskCreate, session: Session = Depends(get_session)) -> TaskOut:
    """FR-006."""
    return task_service.create_task(session, data)


@router.get(
    "/{task_id}",
    response_model=TaskOut,
    summary="Получить задачу",
    description="FR-009. Одна задача по id.",
    responses=error_responses(404, 422),
)
def get_task(task_id: UUID, session: Session = Depends(get_session)) -> TaskOut:
    """FR-009."""
    return task_service.get_task(session, task_id)


@router.patch(
    "/{task_id}",
    response_model=TaskOut,
    summary="Изменить задачу",
    description="FR-010, FR-011. Передаются только изменяемые поля; пустое тело ничего не меняет.",
    responses=error_responses(404, 422),
)
def update_task(
    task_id: UUID, data: TaskUpdate, session: Session = Depends(get_session)
) -> TaskOut:
    """FR-010, FR-011."""
    return task_service.update_task(session, task_id, data)


@router.delete(
    "/{task_id}",
    status_code=204,
    response_class=Response,
    summary="Удалить задачу",
    description="FR-012. Повторное удаление — 404.",
    responses=error_responses(404, 422),
)
def delete_task(task_id: UUID, session: Session = Depends(get_session)) -> Response:
    """FR-012."""
    task_service.delete_task(session, task_id)
    return Response(status_code=204)
