"""Схемы задач (FR-005 – FR-013)."""

from datetime import datetime
from enum import StrEnum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

from backend.domain.models.limits import TASK_DESCRIPTION_MAX, TASK_TITLE_MAX
from backend.schemas.common import as_utc


class TaskStatus(StrEnum):
    todo = "todo"
    in_progress = "in_progress"
    done = "done"


class TaskCreate(BaseModel):
    """Тело POST /api/tasks (FR-006)."""

    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid",  # опечатка в имени поля — 422, а не тихое «ничего не изменилось»
        json_schema_extra={
            "examples": [
                {
                    "title": "Лабораторная работа 1",
                    "course_id": "6f1c2a4e-8b1d-4c3a-9e2f-1a2b3c4d5e6f",
                    "description": "Отчёт и защита",
                    "due_at": "2026-12-20T18:00:00Z",
                }
            ]
        },
    )

    title: str = Field(min_length=1, max_length=TASK_TITLE_MAX)
    course_id: UUID
    description: str | None = Field(default=None, max_length=TASK_DESCRIPTION_MAX)
    due_at: datetime | None = Field(default=None, description="Срок, ISO 8601; без пояса — UTC")

    @field_validator("due_at")
    @classmethod
    def _due_to_utc(cls, value: datetime | None) -> datetime | None:
        return as_utc(value)


class TaskUpdate(BaseModel):
    """Тело PATCH /api/tasks/{task_id} (FR-010, FR-011). Передаются только меняемые поля."""

    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid",  # опечатка в имени поля — 422, а не тихое «ничего не изменилось»
        json_schema_extra={"examples": [{"status": "done"}, {"due_at": "2026-12-25T18:00:00Z"}]},
    )

    title: str | None = Field(default=None, min_length=1, max_length=TASK_TITLE_MAX)
    course_id: UUID | None = None
    description: str | None = Field(default=None, max_length=TASK_DESCRIPTION_MAX)
    due_at: datetime | None = None
    status: TaskStatus | None = None

    @field_validator("title", "course_id", "status", mode="before")
    @classmethod
    def _not_null(cls, value: object) -> object:
        # validator вызывается только для переданных полей: явный null здесь запрещён (PRD, FR-010)
        if value is None:
            raise ValueError("значение не может быть null")
        return value

    @field_validator("due_at")
    @classmethod
    def _due_to_utc(cls, value: datetime | None) -> datetime | None:
        return as_utc(value)


class TaskOut(BaseModel):
    """Задача в ответе. is_overdue вычисляет сервис (FR-013)."""

    id: UUID
    course_id: UUID
    title: str
    description: str | None
    status: TaskStatus
    due_at: datetime | None
    is_overdue: bool = Field(description="Срок прошёл, а задача не выполнена (FR-013)")
    created_at: datetime
    updated_at: datetime

    @field_validator("due_at", "created_at", "updated_at")
    @classmethod
    def _to_utc(cls, value: datetime | None) -> datetime | None:
        return as_utc(value)
