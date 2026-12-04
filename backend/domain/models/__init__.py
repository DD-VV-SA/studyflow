"""Все модели импортируются здесь, чтобы create_all знал обо всех таблицах."""

from backend.domain.models.base import Base
from backend.domain.models.course import Course
from backend.domain.models.task import STATUSES, Task

__all__ = ["Base", "Course", "Task", "STATUSES"]
