"""Схемы дисциплин (FR-001 – FR-004)."""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

from backend.domain.models.limits import COURSE_NAME_MAX
from backend.schemas.common import as_utc


class CourseCreate(BaseModel):
    """Тело POST /api/courses. Пробелы по краям обрезаются до проверки длины."""

    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid",  # опечатка в имени поля — 422, а не тихое «ничего не изменилось»
        json_schema_extra={"examples": [{"name": "Математический анализ"}]},
    )

    name: str = Field(min_length=1, max_length=COURSE_NAME_MAX, description="Название дисциплины")


class CourseUpdate(CourseCreate):
    """Тело PATCH /api/courses/{course_id} (FR-003): те же правила названия, что при создании."""

    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid",
        json_schema_extra={"examples": [{"name": "Физическая культура"}]},
    )


class CourseOut(BaseModel):
    """Дисциплина в ответе."""

    id: UUID
    name: str
    task_count: int = Field(description="Число задач дисциплины")
    created_at: datetime

    @field_validator("created_at")
    @classmethod
    def _to_utc(cls, value: datetime) -> datetime:
        return as_utc(value)
