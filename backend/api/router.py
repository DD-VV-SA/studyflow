"""Общий роутер /api: собирает роутеры ресурсов."""

from fastapi import APIRouter

from backend.api import courses, summary, tasks

api_router = APIRouter(prefix="/api")
api_router.include_router(courses.router)
api_router.include_router(tasks.router)
api_router.include_router(summary.router)


@api_router.get("/health", summary="Проверка, что сервер отвечает", tags=["Служебные"])
def health() -> dict[str, str]:
    """Простейшая проверка живости процесса."""
    return {"status": "ok"}
