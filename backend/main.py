"""Точка входа FastAPI. Запуск: uvicorn backend.main:app --reload --port 8000"""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.api.router import api_router
from backend.config import CORS_ORIGINS
from backend.database import create_tables
from backend.error_handlers import register_error_handlers


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    create_tables()  # таблицы создаются из моделей при старте, миграций нет
    yield


app = FastAPI(
    title="studyflow API",
    version="0.2.0",
    description="Учебный трекер дедлайнов: дисциплины, задачи, сроки. Требования — docs/PRD.md.",
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["*"],
    expose_headers=["X-Total-Count"],  # иначе браузер не даст фронтенду прочитать заголовок
)
register_error_handlers(app)
app.include_router(api_router)
