"""Точка входа FastAPI. Запуск: uvicorn backend.main:app --reload --port 8000"""

from fastapi import FastAPI

from backend.api.router import api_router

app = FastAPI(title="studyflow", version="0.1.0", description="Учебный трекер дедлайнов")
app.include_router(api_router)
