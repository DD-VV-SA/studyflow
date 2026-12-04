"""Общие схемы и помощники для дат."""

from datetime import UTC, datetime

from pydantic import BaseModel, Field


class ErrorOut(BaseModel):
    """Единый формат ошибки (FR-015): ровно два поля."""

    detail: str = Field(examples=["Задача не найдена"])
    code: str = Field(examples=["task_not_found"])


def as_utc(value: datetime | None) -> datetime | None:
    """Приводит дату к UTC. Дата без часового пояса считается UTC (PRD, FR-006)."""
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=UTC)
    return value.astimezone(UTC)
