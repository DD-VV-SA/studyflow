# Архитектура studyflow

Решения выводятся из требований `docs/PRD.md` и ограничений `AGENTS.md`. Ключевые решения
оформлены как ADR в `docs/adr/`.

## 1. Общая схема

```
 Браузер (React + TypeScript, Vite)
   pages/  →  components/  →  api/client.ts
                                   │  HTTP JSON, CORS, X-Total-Count
                                   ▼
 FastAPI  api/ (роутеры, валидация Pydantic)
            → service/ (бизнес-правила, транзакции)
               → repository/ (запросы SQLAlchemy с параметрами)
                  → domain/models/ (таблицы)
                     → SQLite (файл studyflow.db)
```

Почему так:

- **Один пользователь на своём компьютере, без внешних сервисов** (PRD, раздел 6) →
  SQLite в файле, без сервера БД (ADR-0001).
- **Требования сформулированы через HTTP-коды и форматы** (FR-001 – FR-015) → REST API на FastAPI:
  он сам проверяет типы по Pydantic-схемам и выгружает OpenAPI, по которому работает
  контрактный тест и строятся типы фронтенда (ADR-0003).
- **Бизнес-правила — главное, что ломается** (409 при удалении дисциплины с задачами,
  сортировка со сроками `null`, просрочка) → отдельный слой `service/`, который тестируется
  на настоящей SQLite без HTTP.

## 2. Бэкенд

| Слой | Каталог | Ответственность | Пример |
|---|---|---|---|
| API | `backend/api/` | маршруты, параметры, коды ответов, описание для OpenAPI | `tasks.py`: `GET /api/tasks` |
| Схемы | `backend/schemas/` | формат запросов и ответов, проверка длины и типов | `TaskCreate`: `title` 1–200 |
| Сервис | `backend/service/` | правила FR, транзакции, ошибки предметной области | `delete_course` → 409 `course_has_tasks` (FR-004) |
| Репозиторий | `backend/repository/` | запросы SQLAlchemy, сортировка, подсчёт | `list_tasks`: сроки `null` в конце (FR-007) |
| Модели | `backend/domain/models/` | таблицы, ограничения, индексы | `Task.course_id` с `ondelete="RESTRICT"` |

Сквозные части:

- `backend/errors.py` — `NotFoundError`, `ConflictError`, `ValidationFailedError`. Сервис не знает про HTTP.
- `backend/error_handlers.py` — любые ошибки → `{"detail", "code"}` (FR-015), трейсбек только в лог.
- `backend/service/transaction.py` — фиксация или откат на уровне сервиса.
- `backend/service/pagination.py` — границы `limit`/`offset` в одном месте для API и сервиса.

### Модель данных

```
courses                              tasks
──────────────────────────           ─────────────────────────────────────────
id          TEXT(36) PK              id          TEXT(36) PK
name        TEXT(100) NOT NULL       course_id   TEXT(36) NOT NULL → courses.id (RESTRICT), индекс
name_key    TEXT(100) UNIQUE         title       TEXT(200) NOT NULL
created_at  DATETIME NOT NULL        description TEXT(2000) NULL
                                     status      TEXT(20) NOT NULL, CHECK in (todo, in_progress, done), индекс
                                     due_at      DATETIME NULL, индекс
                                     created_at  DATETIME NOT NULL
                                     updated_at  DATETIME NOT NULL
```

| Решение | Почему |
|---|---|
| `name_key = name.strip().casefold()` с уникальным индексом | FR-001: уникальность без учёта регистра; `LOWER()` в SQLite не работает с кириллицей (проверено) |
| `ON DELETE RESTRICT` + проверка в сервисе | FR-004: дисциплину с задачами удалять нельзя. Проверка в сервисе даёт понятный 409, ограничение в БД — защита, если сервис обойдут |
| `PRAGMA foreign_keys=ON` при подключении | без неё SQLite не проверяет внешние ключи вообще |
| Индексы `course_id`, `status`, `due_at` | фильтры FR-005, FR-008 и сортировка FR-007 |
| Даты в UTC без часового пояса | SQLite не хранит пояс; API всегда отдаёт `Z` (PRD, раздел 4) |
| UUID строкой | соглашение навыка `api-design`; id нельзя перебрать по порядку |
| Без миграций, `create_all` при старте | ограничение `AGENTS.md` |

## 3. Фронтенд

### Структура каталогов

```
frontend/src/
├── main.tsx                — точка входа
├── App.tsx                 — шапка с вкладками и выбор экрана
├── api/
│   ├── schema.ts           — типы, сгенерированные из docs/openapi.json (openapi-typescript)
│   ├── types.ts            — короткие имена типов: Task, Course, Summary …
│   └── client.ts           — fetch с таймаутом, разбор ошибок, по методу на эндпоинт
├── components/
│   ├── ui/                 — Button, Input, Select, Textarea, Card, Badge, Spinner, Modal
│   ├── states/             — LoadingState, EmptyState, ErrorState
│   ├── tasks/              — TaskTable, TaskFilters, TaskForm, Pagination, StatusBadge
│   ├── courses/            — CourseTable, CourseForm
│   └── summary/            — SummaryCards, UpcomingList
├── pages/                  — TasksPage, SummaryPage, CoursesPage
├── utils/                  — dates.ts (показ в поясе браузера), validation.ts (правила PRD)
└── styles/                 — tokens.css (дизайн-токены), global.css
```

### Компоненты

| Компонент | Что делает |
|---|---|
| `App` | Вкладки «Задачи / Сводка / Дисциплины», хранит текущий экран |
| `TasksPage` | Загружает задачи и дисциплины, держит фильтры и страницу, открывает форму |
| `TaskTable` | Таблица задач; сама показывает загрузку, пустое состояние и ошибку по пропсам |
| `TaskFilters` | Выпадающие списки дисциплины и статуса, кнопка «Сбросить» |
| `TaskForm` | Форма создания и правки, проверка по правилам PRD до отправки, ошибки сервера у полей |
| `Pagination` | «Показано a–b из N», кнопки «Назад» и «Вперёд» |
| `StatusBadge` | Бейдж статуса и просрочки с цветом из токенов |
| `SummaryPage`, `SummaryCards`, `UpcomingList` | Сводка FR-014 |
| `CoursesPage`, `CourseTable`, `CourseForm` | Дисциплины FR-001 – FR-004 |
| `LoadingState`, `EmptyState`, `ErrorState` | Состояния экрана из `docs/SCREENS.md` — отдельными компонентами |
| `Button`, `Input`, `Select`, `Textarea`, `Card`, `Badge`, `Spinner`, `Modal` | Базовые компоненты без знания о задачах |

### Состояние и загрузка данных

| Вопрос | Решение | Почему |
|---|---|---|
| Где хранить данные | `useState` в странице, данные передаются вниз пропсами | три экрана и один пользователь — глобальное хранилище (Redux и т. п.) не нужно (ADR-0002) |
| Как загружать | загрузка при открытии экрана и при смене фильтров или страницы; после изменения — перезагрузка текущей страницы | список приходит страницами с сервера (FR-007), кэш между экранами не нужен |
| Пагинация | серверная, `limit=20`, `offset` | FR-007: клиент не должен тянуть все задачи сразу |
| Роутинг | вкладки в `App` без библиотеки роутинга | PRD не требует ссылок на отдельные экраны; не добавляем зависимость (`AGENTS.md`) |

### Слой API-клиента и обработка ошибок

- Базовый адрес — `VITE_API_URL`, по умолчанию `http://localhost:8000`.
- Таймаут 10 секунд через `AbortController`.
- Любая ошибка превращается в `ApiError` с полями `status`, `code`, `message`, `field`:
  - 422 с кодом `<поле>_invalid` → `field = <поле>`, форма показывает текст у поля;
  - 404 → «Не найдено»; 409 → текст `detail` от сервера;
  - сеть недоступна или таймаут → «Нет связи с сервером» и состояние ErrorState с «Повторить».
- `X-Total-Count` читается из заголовка (сервер открывает его через CORS `expose_headers`).

## 4. Рассмотренная альтернатива

**Next.js + серверный рендеринг вместо React + Vite.** Дал бы роутинг и SSR, но приложение
локальное, на одного пользователя, без SEO; второй сервер Node.js усложнил бы запуск
(NFR-6 — запуск из чистого клона за 10 минут). Выбран React + Vite: статическая сборка,
которую можно отдать nginx (ЛР № 8), и быстрый перезапуск при разработке.

## 5. ADR

| № | Решение | Файл |
|---|---|---|
| 0001 | Хранилище — SQLite + SQLAlchemy | `docs/adr/0001-sqlite-storage.md` |
| 0002 | Состояние фронтенда без глобального хранилища | `docs/adr/0002-frontend-state.md` |
| 0003 | OpenAPI выгружается из кода и проверяется контрактным тестом | `docs/adr/0003-openapi-from-code.md` |
