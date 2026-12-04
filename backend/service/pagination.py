"""Правила пагинации списков (FR-007) — в одном месте для API и сервисов."""

from backend.errors import ValidationFailedError

DEFAULT_LIMIT = 20
MAX_LIMIT = 100


def check_page(limit: int, offset: int) -> None:
    """limit 1..100, offset >= 0. Выход за границы — ошибка, а не тихое усечение."""
    if not 1 <= limit <= MAX_LIMIT:
        raise ValidationFailedError(
            f"Поле «limit»: должно быть от 1 до {MAX_LIMIT}", "limit_invalid"
        )
    if offset < 0:
        raise ValidationFailedError("Поле «offset»: должно быть не меньше 0", "offset_invalid")
