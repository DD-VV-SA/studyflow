# Спецификация REST API studyflow

Версия 1.0. Источник требований — `docs/PRD.md`, соглашения — навык `api-design`.
Машиночитаемая версия — `docs/openapi.json` (OpenAPI 3.1, выгружается из приложения
командой `python scripts/export_openapi.py`; контрактный тест проверяет, что файл совпадает
с приложением).

## Общие правила

- Базовый префикс — `/api`, версионирования в URL нет.
- Тела запросов и ответов — JSON, имена полей — `snake_case`.
- Идентификаторы — UUID v4, генерируются сервером. В пути — `course_id`, `task_id`.
- Даты — ISO 8601 в UTC с `Z` на конце: `2026-12-20T18:00:00Z`. Дата без часового пояса
  во входных данных считается UTC.
- Списки: query-параметры `limit` (1–100, по умолчанию 20) и `offset` (от 0, по умолчанию 0),
  общее число записей — в заголовке `X-Total-Count`. `limit` вне диапазона — 422, а не усечение.
- Создание — 201, частичное изменение — `PATCH` и 200, удаление — 204 без тела.
- Неизвестное поле в теле запроса — 422 `<поле>_invalid` («неизвестное поле»), а не тихий игнор:
  опечатка вида `stauts` иначе давала бы 200 без изменений.

## Модель ошибок (FR-015)

Любая ошибка возвращается в одном виде — ровно два поля:

```json
{ "detail": "Поле «title»: длина должна быть от 1 до 200 символов", "code": "title_invalid" }
```

| HTTP | Когда | `code` |
|---|---|---|
| 404 | ресурс не найден | `course_not_found`, `task_not_found` |
| 404 | неизвестный маршрут | `not_found` |
| 405 | метод не поддерживается | `method_not_allowed` |
| 409 | конфликт | `course_name_taken`, `course_has_tasks` |
| 422 | ошибка конкретного поля | `<поле>_invalid`: `name_invalid`, `title_invalid`, `description_invalid`, `due_at_invalid`, `course_id_invalid`, `status_invalid`, `task_id_invalid`, `limit_invalid`, `offset_invalid` |
| 422 | тело запроса не JSON-объект | `validation_failed` |
| 500 | внутренняя ошибка | `internal_error` (без трейсбека) |

## Схемы

**Course** (ответ)

| Поле | Тип | Описание |
|---|---|---|
| `id` | string (uuid) | Идентификатор |
| `name` | string | Название, 1–100 символов |
| `task_count` | integer | Число задач дисциплины |
| `created_at` | string (date-time) | Когда создана |

**CourseCreate** / **CourseUpdate** (запрос): `name` — string, 1–100 символов после обрезки пробелов.

**Task** (ответ)

| Поле | Тип | Описание |
|---|---|---|
| `id` | string (uuid) | Идентификатор |
| `course_id` | string (uuid) | Дисциплина |
| `title` | string | Название, 1–200 символов |
| `description` | string \| null | Описание, до 2000 символов |
| `status` | `todo` \| `in_progress` \| `done` | Статус |
| `due_at` | string (date-time) \| null | Срок |
| `is_overdue` | boolean | Срок прошёл, а задача не выполнена (FR-013) |
| `created_at` | string (date-time) | Когда создана |
| `updated_at` | string (date-time) | Когда изменена |

**TaskCreate** (запрос): `title` (обязательно), `course_id` (обязательно), `description`, `due_at`.

**TaskUpdate** (запрос): любые из `title`, `course_id`, `description`, `due_at`, `status`.
`null` допустим только для `description` и `due_at`.

**Summary** (ответ): `total`, `by_status` (`todo`, `in_progress`, `done`), `overdue`,
`upcoming` — массив Task, до 5 элементов.

## Эндпоинты

### Дисциплины

| Метод и путь | FR | Параметры | Успех | Ошибки |
|---|---|---|---|---|
| `GET /api/courses` | FR-002 | `limit`, `offset` | 200, `Course[]`, `X-Total-Count` | 422 |
| `POST /api/courses` | FR-001 | тело `CourseCreate` | 201, `Course` | 409 `course_name_taken`, 422 |
| `PATCH /api/courses/{course_id}` | FR-003 | тело `CourseUpdate` | 200, `Course` | 404, 409, 422 |
| `DELETE /api/courses/{course_id}` | FR-004 | — | 204 | 404, 409 `course_has_tasks`, 422 |

Пример создания:

```http
POST /api/courses
{"name": "Математический анализ"}

201 Created
{"id": "6f1c…", "name": "Математический анализ", "task_count": 0, "created_at": "2026-12-04T10:00:00Z"}
```

### Задачи

| Метод и путь | FR | Параметры | Успех | Ошибки |
|---|---|---|---|---|
| `GET /api/tasks` | FR-005, FR-007, FR-008 | `course_id`, `status`, `limit`, `offset` | 200, `Task[]`, `X-Total-Count` | 422 |
| `POST /api/tasks` | FR-006 | тело `TaskCreate` | 201, `Task` | 422 |
| `GET /api/tasks/{task_id}` | FR-009 | — | 200, `Task` | 404, 422 |
| `PATCH /api/tasks/{task_id}` | FR-010, FR-011 | тело `TaskUpdate` | 200, `Task` | 404, 422 |
| `DELETE /api/tasks/{task_id}` | FR-012 | — | 204 | 404, 422 |

Сортировка списка: `due_at` по возрастанию, задачи без срока в конце, затем `created_at`, затем `id`.

Пример создания:

```http
POST /api/tasks
{"title": "Лабораторная 1", "course_id": "6f1c…", "due_at": "2026-12-20T18:00:00Z"}

201 Created
{"id": "a2b4…", "course_id": "6f1c…", "title": "Лабораторная 1", "description": null,
 "status": "todo", "due_at": "2026-12-20T18:00:00Z", "is_overdue": false,
 "created_at": "2026-12-04T10:05:00Z", "updated_at": "2026-12-04T10:05:00Z"}
```

Пример ошибки валидации:

```http
POST /api/tasks
{"title": "   ", "course_id": "6f1c…"}

422 Unprocessable Entity
{"detail": "Поле «title»: длина должна быть от 1 до 200 символов", "code": "title_invalid"}
```

### Сводка

| Метод и путь | FR | Успех |
|---|---|---|
| `GET /api/summary` | FR-014 | 200, `Summary` |

```json
{"total": 10, "by_status": {"todo": 3, "in_progress": 2, "done": 5}, "overdue": 1, "upcoming": []}
```

### Служебные (ЛР № 8)

| Метод и путь | Назначение | Ответ |
|---|---|---|
| `GET /api/health` | liveness: процесс отвечает; к базе не обращается | 200 `{"status": "ok", "version": "1.0.0", "uptime_seconds": 12.3, "timestamp": "…Z"}` |
| `GET /api/health/ready` | readiness: файл базы на месте и запрос выполняется | 200 `{"status": "ok", "database": "ok"}` или **503** `{"status": "degraded", "database": "error"}` |

Служебные ответы — отчёт о состоянии, а не ошибка запроса, поэтому 503 у readiness имеет
свой формат, а не `{"detail", "code"}`. Каждый ответ API содержит заголовок `X-Request-ID`
(из запроса, если он безопасный, иначе новый UUID) — по нему запрос ищется в логах.

## Что реализуется в каком этапе

| Этап | Эндпоинты |
|---|---|
| Прототип (ЛР № 6) — только Must | `GET/POST /api/courses`, `DELETE /api/courses/{course_id}`, `GET/POST /api/tasks`, `PATCH/DELETE /api/tasks/{task_id}` |
| Реализация (ЛР № 7) — Should | `PATCH /api/courses/{course_id}`, `GET /api/tasks/{task_id}`, `is_overdue`, `GET /api/summary` |
