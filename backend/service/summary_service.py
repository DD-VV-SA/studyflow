"""Сводка по срокам (FR-014)."""

from datetime import datetime

from sqlalchemy.orm import Session

from backend.domain.models import STATUSES
from backend.domain.models.base import utc_now
from backend.repository import task_repository
from backend.schemas.summary import StatusCounts, SummaryOut
from backend.service.task_service import to_out

UPCOMING_LIMIT = 5


def get_summary(session: Session, now: datetime | None = None) -> SummaryOut:
    """Счётчики по статусам, число просроченных и до 5 ближайших невыполненных задач.

    now передаётся в тестах, чтобы проверять границы без ожидания реального времени.
    """
    now = now or utc_now()
    counts = task_repository.count_by_status(session)
    by_status = {status: counts.get(status, 0) for status in STATUSES}
    upcoming = task_repository.list_upcoming(session, now, UPCOMING_LIMIT)
    return SummaryOut(
        total=sum(by_status.values()),
        by_status=StatusCounts(**by_status),
        overdue=task_repository.count_overdue(session, now),
        upcoming=[to_out(task, now) for task in upcoming],
    )
