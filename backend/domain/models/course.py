"""Дисциплина (FR-001 – FR-004)."""

from datetime import datetime

from sqlalchemy import DateTime, String
from sqlalchemy.orm import Mapped, mapped_column

from backend.domain.models.base import Base, new_id, utc_now


class Course(Base):
    __tablename__ = "courses"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    # ключ для проверки уникальности без учёта регистра: LOWER() в SQLite не понимает кириллицу,
    # поэтому считаем его в Python (name.strip().casefold()) и вешаем уникальный индекс
    name_key: Mapped[str] = mapped_column(String(100), nullable=False, unique=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=utc_now)
