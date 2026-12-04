"""Проверки здоровья: liveness (процесс жив) и readiness (готов принимать запросы)."""

import time
from datetime import UTC, datetime

from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy import Engine

from backend.config import VERSION
from backend.database import check_database, get_engine

router = APIRouter(prefix="/health", tags=["Служебные"])
STARTED_AT = time.monotonic()


class HealthOut(BaseModel):
    status: str
    version: str
    uptime_seconds: float
    timestamp: datetime


class ReadyOut(BaseModel):
    status: str
    database: str


@router.get(
    "",
    response_model=HealthOut,
    summary="Liveness: процесс отвечает",
    description="Не обращается к базе: перезапускать процесс из-за недоступной БД бессмысленно.",
)
def health() -> HealthOut:
    return HealthOut(
        status="ok",
        version=VERSION,
        uptime_seconds=round(time.monotonic() - STARTED_AT, 1),
        timestamp=datetime.now(UTC),
    )


@router.get(
    "/ready",
    response_model=ReadyOut,
    summary="Readiness: база доступна",
    description="200 — можно принимать запросы, 503 — база недоступна (а не 500).",
    responses={503: {"model": ReadyOut, "description": "База данных недоступна"}},
)
def ready(engine: Engine = Depends(get_engine)) -> ReadyOut | JSONResponse:
    if check_database(engine):
        return ReadyOut(status="ok", database="ok")
    return JSONResponse(status_code=503, content={"status": "degraded", "database": "error"})
