"""Точка входа FastAPI. Запуск: uvicorn backend.main:app --reload --port 8000"""

import logging
import re
import time
import uuid
from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware

from backend.api.router import api_router
from backend.config import VERSION, settings
from backend.database import create_tables
from backend.error_handlers import handle_unexpected_error, register_error_handlers
from backend.logging_setup import request_id_var, setup_logging

setup_logging(settings.log_level, json_format=settings.is_production)
logger = logging.getLogger("studyflow")
# свой X-Request-ID принимаем, только если он короткий и без спецсимволов — иначе это путь
# для подделки строк в логе
SAFE_REQUEST_ID = re.compile(r"^[A-Za-z0-9._-]{1,64}$")


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    create_tables()  # таблицы создаются из моделей при старте, миграций нет
    logger.info("studyflow %s запущен, режим %s", VERSION, settings.app_env)
    yield


app = FastAPI(
    title="studyflow API",
    version=VERSION,
    description="Учебный трекер дедлайнов: дисциплины, задачи, сроки. Требования — docs/PRD.md.",
    lifespan=lifespan,
)


@app.middleware("http")
async def request_context(
    request: Request, call_next: Callable[[Request], Awaitable[Response]]
) -> Response:
    """X-Request-ID для каждого запроса и одна строка лога: метод, путь, статус, длительность.

    Тело запроса и query-строку не логируем: там могут быть персональные данные.
    """
    incoming = request.headers.get("X-Request-ID", "")
    request_id = incoming if SAFE_REQUEST_ID.match(incoming) else str(uuid.uuid4())
    token = request_id_var.set(request_id)
    started = time.perf_counter()
    try:
        try:
            response = await call_next(request)
        except Exception as error:  # чтобы и у ответа 500 были X-Request-ID и строка лога
            response = await handle_unexpected_error(request, error)
        response.headers["X-Request-ID"] = request_id
        logger.info(
            "request",
            extra={
                "method": request.method,
                "path": request.url.path,
                "status": response.status_code,
                "duration_ms": round((time.perf_counter() - started) * 1000, 1),
            },
        )
        return response
    finally:
        request_id_var.reset(token)


app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["*"],
    expose_headers=["X-Total-Count", "X-Request-ID"],
)
register_error_handlers(app)
app.include_router(api_router)
