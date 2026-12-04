"""Конфигурация (ЛР8): production не стартует без SECRET_KEY, настройки читаются из окружения."""

import pytest
from pydantic import ValidationError

from backend.config import Settings


def make(**env) -> Settings:
    # _env_file=None — тест не должен зависеть от .env на машине разработчика
    return Settings(_env_file=None, **env)


def test_development_works_with_defaults():
    settings = make()
    assert settings.app_env == "development"
    assert settings.database_url.startswith("sqlite:///")
    assert settings.cors_origin_list == ["http://localhost:5173"]


@pytest.mark.parametrize("secret", ["", "change-me", "change-me-in-production"])
def test_production_requires_real_secret_key(secret):
    with pytest.raises(ValidationError, match="SECRET_KEY"):
        make(app_env="production", secret_key=secret)


def test_production_with_secret_key_is_allowed():
    assert make(app_env="production", secret_key="long-random-secret").is_production


def test_unknown_app_env_is_rejected():
    with pytest.raises(ValidationError):
        make(app_env="prod")


def test_settings_come_from_environment(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "sqlite:////data/studyflow.db")
    monkeypatch.setenv("CORS_ORIGINS", "http://localhost:8080, http://localhost:5173")
    settings = make()
    assert settings.database_url == "sqlite:////data/studyflow.db"
    assert settings.cors_origin_list == ["http://localhost:8080", "http://localhost:5173"]
