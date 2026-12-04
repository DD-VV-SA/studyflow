"""Схема сводки (FR-014)."""

from pydantic import BaseModel, Field

from backend.schemas.task import TaskOut


class StatusCounts(BaseModel):
    todo: int
    in_progress: int
    done: int


class SummaryOut(BaseModel):
    total: int = Field(description="Всего задач")
    by_status: StatusCounts
    overdue: int = Field(description="Просрочено: срок прошёл, статус не done")
    upcoming: list[TaskOut] = Field(description="До 5 невыполненных задач с ближайшим сроком")
