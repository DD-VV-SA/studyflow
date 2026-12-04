"""Ошибки предметной области. Сервисы бросают их, а main.py превращает в ответ {detail, code}."""


class AppError(Exception):
    """Базовая ошибка приложения."""

    status_code = 400

    def __init__(self, detail: str, code: str) -> None:
        super().__init__(detail)
        self.detail = detail
        self.code = code


class NotFoundError(AppError):
    status_code = 404


class ConflictError(AppError):
    status_code = 409


class ValidationFailedError(AppError):
    status_code = 422
