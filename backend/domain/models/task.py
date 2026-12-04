"""Учебная задача (FR-005 – FR-013)."""

from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from backend.domain.models.base import Base, new_id, utc_now
from backend.domain.models.limits import TASK_DESCRIPTION_MAX, TASK_TITLE_MAX

STATUSES = ("todo", "in_progress", "done")


class Task(Base):
    __tablename__ = "tasks"
    __table_args__ = (
        CheckConstraint("status IN ('todo', 'in_progress', 'done')", name="ck_tasks_status"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    # RESTRICT: дисциплину с задачами удалить нельзя (FR-004), каскадного удаления нет
    course_id: Mapped[str] = mapped_column(
        ForeignKey("courses.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(TASK_TITLE_MAX), nullable=False)
    description: Mapped[str | None] = mapped_column(String(TASK_DESCRIPTION_MAX), nullable=True)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="todo", index=True)
    due_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=utc_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=utc_now)
