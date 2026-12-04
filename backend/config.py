"""Конфигурация приложения из переменных окружения и файла .env (pydantic-settings).

Все параметры, которые отличаются между разработкой и production, — только здесь.
"""

import sys
from functools import lru_cache
from typing import Literal

from pydantic import ValidationError, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

VERSION = "1.0.0"
PLACEHOLDER_SECRETS = {"", "change-me", "change-me-in-production"}


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_env: Literal["development", "production"] = "development"
    secret_key: str = ""
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR"] = "INFO"
    database_url: str = "sqlite:///./studyflow.db"
    api_prefix: str = "/api"
    cors_origins: str = "http://localhost:5173"  # через запятую

    @model_validator(mode="after")
    def _production_requires_secret(self) -> "Settings":
        # в production нельзя стартовать с пустым ключом или ключом из .env.example
        if self.app_env == "production" and self.secret_key in PLACEHOLDER_SECRETS:
            raise ValueError(
                "в production нужно задать SECRET_KEY (не пустой и не из .env.example)"
            )
        return self

    @property
    def is_production(self) -> bool:
        return self.app_env == "production"

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


def _describe(error: dict) -> str:
    """Одна ошибка настройки: имя переменной окружения и что не так."""
    name = ".".join(map(str, error["loc"])).upper() or "настройки"
    return f"{name}: {error['msg'].removeprefix('Value error, ')}"


@lru_cache
def get_settings() -> Settings:
    """Настройки читаются один раз. Ошибка конфигурации — понятное сообщение и выход с кодом 1."""
    try:
        return Settings()
    except ValidationError as error:
        problems = "; ".join(_describe(e) for e in error.errors())
        sys.exit(f"Ошибка конфигурации studyflow — {problems}")


settings = get_settings()
