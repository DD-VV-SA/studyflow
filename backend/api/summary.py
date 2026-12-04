"""Роутер /api/summary (FR-014)."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.api.responses import error_responses
from backend.database import get_session
from backend.schemas.summary import SummaryOut
from backend.service import summary_service

router = APIRouter(prefix="/summary", tags=["Сводка"])


@router.get(
    "",
    response_model=SummaryOut,
    summary="Сводка по срокам",
    description="FR-014. Счётчики по статусам, число просроченных, до 5 ближайших сроков.",
    responses=error_responses(),
)
def get_summary(session: Session = Depends(get_session)) -> SummaryOut:
    """FR-014."""
    return summary_service.get_summary(session)
