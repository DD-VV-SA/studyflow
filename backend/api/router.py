"""Общий роутер API: собирает роутеры ресурсов под префиксом из настроек."""

from fastapi import APIRouter

from backend.api import courses, health, summary, tasks
from backend.config import settings

api_router = APIRouter(prefix=settings.api_prefix)
api_router.include_router(courses.router)
api_router.include_router(tasks.router)
api_router.include_router(summary.router)
api_router.include_router(health.router)
