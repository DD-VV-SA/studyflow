"""Описание ответов для OpenAPI: ошибки и заголовок X-Total-Count."""

from typing import Any

from backend.schemas.common import ErrorOut

_DESCRIPTIONS = {
    404: "Ресурс не найден",
    409: "Конфликт с текущим состоянием данных",
    422: "Ошибка валидации входных данных",
    500: "Внутренняя ошибка сервера",
}

TOTAL_COUNT_HEADER = {
    "X-Total-Count": {
        "description": "Общее число записей без учёта limit и offset",
        "schema": {"type": "integer"},
    }
}


def error_responses(*codes: int) -> dict[int | str, dict[str, Any]]:
    """Схемы ошибок {detail, code} для перечисленных кодов; 500 добавляется всегда."""
    return {code: {"model": ErrorOut, "description": _DESCRIPTIONS[code]} for code in (*codes, 500)}
