"""Настройки приложения. Пока только путь к базе, в ЛР8 сюда переедет вся конфигурация."""

import os

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./studyflow.db")
