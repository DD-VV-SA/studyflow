"""Превращает любые ошибки в ответ {"detail", "code"} (FR-015)."""

import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from backend.errors import AppError

logger = logging.getLogger("studyflow")

# понятные русские тексты для типовых ошибок Pydantic
_MESSAGES = {
    "missing": "обязательное поле",
    "extra_forbidden": "неизвестное поле",
    "string_too_long": "не длиннее {max_length} символов",
    "string_type": "должно быть строкой",
    "uuid_parsing": "должно быть UUID",
    "uuid_type": "должно быть UUID",
    "datetime_parsing": "неверный формат даты, нужен ISO 8601",
    "datetime_from_date_parsing": "неверный формат даты, нужен ISO 8601",
    "datetime_type": "неверный формат даты, нужен ISO 8601",
    "int_parsing": "должно быть целым числом",
    "int_type": "должно быть целым числом",
    "greater_than_equal": "должно быть не меньше {ge}",
    "less_than_equal": "должно быть не больше {le}",
}


def _error(status: int, detail: str, code: str) -> JSONResponse:
    return JSONResponse(status_code=status, content={"detail": detail, "code": code})


def _validation_text(error: dict) -> str:
    """Текст ошибки одного поля по-русски."""
    kind = error["type"]
    ctx = error.get("ctx", {})
    if kind == "string_too_short":
        return "значение не может быть пустым" if ctx.get("min_length") == 1 else error["msg"]
    if kind == "value_error":
        return str(ctx.get("error", error["msg"]))
    if kind == "enum":  # Pydantic пишет «'a', 'b' or 'c'» — делаем по-русски
        return "допустимые значения: " + ctx["expected"].replace("'", "").replace(" or ", ", ")
    template = _MESSAGES.get(kind)
    return template.format(**ctx) if template else "некорректное значение"


async def handle_app_error(_request: Request, exc: AppError) -> JSONResponse:
    return _error(exc.status_code, exc.detail, exc.code)


async def handle_validation_error(_request: Request, exc: RequestValidationError) -> JSONResponse:
    first = exc.errors()[0]
    # loc вида ("body", "title") или ("query", "limit"); ("body",) — тело не JSON-объект
    fields = [part for part in first["loc"][1:] if isinstance(part, str)]
    if not fields:
        return _error(422, "Тело запроса должно быть JSON-объектом", "validation_failed")
    field = fields[-1]
    return _error(422, f"Поле «{field}»: {_validation_text(first)}", f"{field}_invalid")


async def handle_http_error(_request: Request, exc: StarletteHTTPException) -> JSONResponse:
    if exc.status_code == 404:
        return _error(404, "Маршрут не найден", "not_found")
    if exc.status_code == 405:
        return _error(405, "Метод не поддерживается для этого адреса", "method_not_allowed")
    return _error(exc.status_code, str(exc.detail), "http_error")


async def handle_unexpected_error(_request: Request, exc: Exception) -> JSONResponse:
    # трейсбек — только в лог сервера, клиенту — общая фраза (FR-015, NFR-4)
    logger.exception("Необработанная ошибка: %s", type(exc).__name__)
    return _error(500, "Внутренняя ошибка сервера", "internal_error")


def register_error_handlers(app: FastAPI) -> None:
    app.add_exception_handler(AppError, handle_app_error)
    app.add_exception_handler(RequestValidationError, handle_validation_error)
    app.add_exception_handler(StarletteHTTPException, handle_http_error)
    app.add_exception_handler(Exception, handle_unexpected_error)
