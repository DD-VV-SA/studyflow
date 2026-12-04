# Матрица трассируемости: требование → реализация → тест

Промпт (ЛР № 6, шаг 1.6; обновлено в ЛР № 7, шаг 2.2): «Построй матрицу трассируемости:
таблица «FR-ID | где реализуется | тест | статус». Покажи FR без теста и FR без реализации.»

Состояние на конец ЛР № 7. Покрытие бэкенда тестами — 99% строк (`pytest --cov=backend`).

| FR | Приоритет | Бэкенд | Фронтенд | Тесты | Статус |
|---|---|---|---|---|---|
| FR-001 Создание дисциплины | M | `course_service.create_course` | `CourseForm` | `test_course_name_is_unique_ignoring_case_and_spaces`, `test_course_name_over_100_chars_fails`, контрактный | готово |
| FR-002 Список дисциплин | M | `course_service.list_courses`, `course_repository.list_with_task_counts` | `CourseTable`, `useCourses` | `test_courses_are_sorted_ignoring_case_with_task_count`, контрактный (`limit > 100`) | готово |
| FR-003 Переименование | S | `course_service.rename_course` | `RenameCourseDialog` | `test_rename_course*` (3), `RenameCourseDialog.test.tsx` (2) | готово |
| FR-004 Удаление дисциплины | M | `course_service.delete_course`, FK `RESTRICT` | `ConfirmDialog` на `CoursesPage` | `test_delete_course_with_tasks_is_forbidden`, `test_delete_empty_course`, `test_database_also_forbids_deleting_course_with_tasks`, ручной сценарий (409 в окне) | готово |
| FR-005 Фильтр по дисциплине | M | `task_repository._filtered` | `TaskFilters` | `test_filter_by_course_returns_only_its_tasks`, `test_filter_by_unknown_course_returns_empty_list`, `TaskFilters.test.tsx`, ручной сценарий 2 | готово |
| FR-006 Создание задачи | M | `task_service.create_task` | `TaskForm`, `validateTask` | 9 тестов сервиса (длины, пробелы, UTC, срок в прошлом, неизвестная дисциплина, гонка), `TaskForm.test.tsx` (4), ручной сценарий 3 | готово |
| FR-007 Сортировка и пагинация | M | `task_repository.list_tasks`, `service/pagination.py` | `Pagination` | `test_tasks_without_due_date_go_last`, `test_equal_due_dates_are_ordered_by_creation`, `test_default_page_is_20…`, `test_limit_*`, `test_*offset*`, ручной сценарий 1 | готово |
| FR-008 Фильтр по статусу | M | `task_repository._filtered` | `TaskFilters` | `test_filter_by_status`, `test_filters_by_course_and_status_work_together`, `TasksPage.test.tsx` | готово |
| FR-009 Просмотр задачи | S | `task_service.get_task` | — (в интерфейсе не нужен) | `test_get_unknown_task_raises_not_found`, контрактный, `test_invalid_uuid_in_path_returns_field_error` | готово (только API) |
| FR-010 Изменение задачи | M | `task_service.update_task` | `TaskForm` | `test_update_changes_only_given_fields`, `test_empty_update_changes_nothing`, `test_update_with_null_due_at_removes_deadline`, `test_null_for_required_field_fails`, `test_typo_in_field_name_is_rejected`, ручной сценарий 4 | готово |
| FR-011 Смена статуса | M | `task_service.update_task` | `TaskForm` (поле «Статус») | `test_marking_overdue_task_done_clears_overdue`, ручной сценарий 4 | готово |
| FR-012 Удаление задачи | M | `task_service.delete_task` | `ConfirmDialog` на `TasksPage` | `test_delete_task_twice_raises_not_found`, ручной сценарий 5 | готово |
| FR-013 Признак просрочки | S | `task_service.is_overdue`, `task_repository.count_overdue` | `StatusBadge` | `test_is_overdue_rule` (6 случаев, включая границу), `test_summary_task_due_exactly_now…`, `TaskTable.test.tsx` | готово |
| FR-014 Сводка | S | `summary_service.get_summary` | `SummaryPage`, `SummaryCards`, `UpcomingList` | `test_summary_counts_and_upcoming`, `test_summary_of_empty_database`, `SummaryCards.test.tsx` (2) | готово |
| FR-015 Единый формат ошибок | M | `error_handlers.py` | `ApiError` в `client.ts` | `test_api.py` (404, 405, не-объект, опечатка в поле), контрактный (`ErrorOut` у 404 и 422) | готово |
| FR-016 Поиск | C | — | — | — | не делаем в этой версии (Won't have now) |

**FR без реализации:** нет (FR-016 сознательно вне объёма).
**FR без теста:** нет.
