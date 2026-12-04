"""Настройки приложения из переменных окружения. В ЛР8 модуль переедет на pydantic-settings."""

import os

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./studyflow.db")
CORS_ORIGINS = os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
