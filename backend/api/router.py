"""Общий роутер /api. Сюда подключаются роутеры отдельных ресурсов."""

from fastapi import APIRouter

api_router = APIRouter(prefix="/api")


@api_router.get("/health", summary="Проверка, что сервер отвечает")
def health() -> dict[str, str]:
    """Простейшая проверка живости процесса."""
    return {"status": "ok"}
