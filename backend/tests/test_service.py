"""Тесты сервисов на настоящей SQLite (без моков репозитория).

Имена тестов описывают поведение; номер требования — в начале docstring.
"""

import uuid
from datetime import UTC, datetime, timedelta, timezone

import pytest
from pydantic import ValidationError
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from backend.domain.models import Task
from backend.errors import ConflictError, NotFoundError, ValidationFailedError
from backend.schemas.course import CourseCreate, CourseUpdate
from backend.schemas.task import TaskCreate, TaskStatus, TaskUpdate
from backend.service import course_service, summary_service, task_service

NOW = datetime(2026, 12, 4, 12, 0)  # «сейчас» для тестов просрочки, UTC без tzinfo


def make_course(session, name="Базы данных"):
    return course_service.create_course(session, CourseCreate(name=name))


def make_task(session, course, title="Задача", due_at=None, **extra):
    data = TaskCreate(title=title, course_id=course.id, due_at=due_at, **extra)
    return task_service.create_task(session, data)


def titles(session, **filters):
    params = {"course_id": None, "status": None, "limit": 100, "offset": 0} | filters
    tasks, _ = task_service.list_tasks(session, **params)
    return [task.title for task in tasks]


# ---------- задачи: создание и валидация (FR-006) ----------


def test_create_task_with_minimal_valid_data(session):
    """FR-006: название и дисциплина — достаточно; статус todo, срока нет."""
    course = make_course(session)
    task = make_task(session, course, title="Лабораторная 1")
    assert task.title == "Лабораторная 1"
    assert task.status == TaskStatus.todo
    assert task.due_at is None
    assert task.is_overdue is False


def test_create_task_trims_title(session):
    """FR-006 (PRD 1.1): название сохраняется без пробелов по краям."""
    task = make_task(session, make_course(session), title="  Курсовая  ")
    assert task.title == "Курсовая"


@pytest.mark.parametrize("title", ["", "   "])
def test_create_task_with_empty_title_fails(title):
    """FR-006: пустое название или из одних пробелов — ошибка валидации."""
    with pytest.raises(ValidationError):
        TaskCreate(title=title, course_id=uuid.uuid4())


def test_create_task_title_201_chars_fails_and_200_is_ok(session):
    """FR-006: граница длины названия — ровно 200 можно, 201 нельзя."""
    with pytest.raises(ValidationError):
        TaskCreate(title="я" * 201, course_id=uuid.uuid4())
    task = make_task(session, make_course(session), title="я" * 200)
    assert len(task.title) == 200


def test_create_task_description_over_2000_fails():
    """FR-006: описание до 2000 символов."""
    with pytest.raises(ValidationError):
        TaskCreate(title="A", course_id=uuid.uuid4(), description="x" * 2001)


def test_create_task_in_unknown_course_fails(session):
    """FR-006: несуществующая дисциплина — course_id_invalid."""
    with pytest.raises(ValidationFailedError) as error:
        task_service.create_task(session, TaskCreate(title="A", course_id=uuid.uuid4()))
    assert error.value.code == "course_id_invalid"


def test_create_task_converts_due_at_to_utc(session):
    """FR-006: дата с часовым поясом хранится и отдаётся в UTC (21:00 МСК = 18:00 UTC)."""
    moscow = timezone(timedelta(hours=3))
    due = datetime(2026, 12, 20, 21, 0, tzinfo=moscow)
    task = make_task(session, make_course(session), due_at=due)
    assert task.due_at == datetime(2026, 12, 20, 18, 0, tzinfo=UTC)
    assert task.due_at.utcoffset() == timedelta(0)


def test_naive_due_at_is_treated_as_utc(session):
    """FR-006: дата без часового пояса считается UTC."""
    task = make_task(session, make_course(session), due_at=datetime(2026, 12, 20, 18, 0))
    assert task.due_at == datetime(2026, 12, 20, 18, 0, tzinfo=UTC)


def test_task_with_past_due_date_is_created_overdue(session):
    """FR-006 + FR-013: срок в прошлом допустим, задача сразу просрочена."""
    task = make_task(session, make_course(session), due_at=datetime(2020, 1, 1, tzinfo=UTC))
    assert task.is_overdue is True


# ---------- список: фильтры, сортировка, пагинация (FR-005, FR-007, FR-008) ----------


def test_filter_by_course_returns_only_its_tasks(session):
    """FR-005: только задачи выбранной дисциплины и верный total."""
    math, db = make_course(session, "Математика"), make_course(session, "Базы данных")
    for i in range(3):
        make_task(session, math, title=f"М{i}")
    make_task(session, db, title="БД")
    tasks, total = task_service.list_tasks(session, math.id, None, 20, 0)
    assert total == 3
    assert {task.course_id for task in tasks} == {math.id}


def test_filter_by_unknown_course_returns_empty_list(session):
    """FR-005: UUID несуществующей дисциплины — пустой список, не ошибка."""
    make_task(session, make_course(session))
    tasks, total = task_service.list_tasks(session, uuid.uuid4(), None, 20, 0)
    assert (tasks, total) == ([], 0)


def test_filter_by_status(session):
    """FR-008: только задачи с нужным статусом."""
    course = make_course(session)
    done = make_task(session, course, title="Сдана")
    make_task(session, course, title="Не сдана")
    task_service.update_task(session, done.id, TaskUpdate(status=TaskStatus.done))
    assert titles(session, status=TaskStatus.done) == ["Сдана"]


def test_filters_by_course_and_status_work_together(session):
    """FR-005 + FR-008: фильтры объединяются логическим «и»."""
    math, db = make_course(session, "Математика"), make_course(session, "Базы данных")
    for course in (math, db):
        task = make_task(session, course, title=f"Готово: {course.name}")
        task_service.update_task(session, task.id, TaskUpdate(status=TaskStatus.done))
        make_task(session, course, title=f"В планах: {course.name}")
    assert titles(session, course_id=db.id, status=TaskStatus.done) == ["Готово: Базы данных"]


def test_tasks_without_due_date_go_last(session):
    """FR-007: сортировка по сроку по возрастанию, задачи без срока — в конце."""
    course = make_course(session)
    make_task(session, course, title="Без срока")
    make_task(session, course, title="Поздно", due_at=datetime(2026, 12, 30, tzinfo=UTC))
    make_task(session, course, title="Рано", due_at=datetime(2026, 12, 10, tzinfo=UTC))
    assert titles(session) == ["Рано", "Поздно", "Без срока"]


def test_equal_due_dates_are_ordered_by_creation(session):
    """FR-007 (PRD 1.1): при одинаковом сроке — по времени создания."""
    course = make_course(session)
    due = datetime(2026, 12, 20, tzinfo=UTC)
    for title in ("Первая", "Вторая", "Третья"):
        make_task(session, course, title=title, due_at=due)
    assert titles(session) == ["Первая", "Вторая", "Третья"]


def test_default_page_is_20_and_total_counts_everything(session):
    """FR-007: по умолчанию 20 задач, total — все 25."""
    course = make_course(session)
    for i in range(25):
        make_task(session, course, title=f"Задача {i}")
    tasks, total = task_service.list_tasks(session, None, None, 20, 0)
    assert (len(tasks), total) == (20, 25)


@pytest.mark.parametrize("limit", [0, 101])
def test_limit_out_of_range_fails(session, limit):
    """FR-007: limit вне 1..100 — ошибка, а не тихое усечение."""
    with pytest.raises(ValidationFailedError) as error:
        task_service.list_tasks(session, None, None, limit, 0)
    assert error.value.code == "limit_invalid"


def test_limit_100_is_allowed(session):
    """FR-007: граница limit = 100 допустима."""
    tasks, _ = task_service.list_tasks(session, None, None, 100, 0)
    assert tasks == []


def test_negative_offset_fails(session):
    with pytest.raises(ValidationFailedError) as error:
        task_service.list_tasks(session, None, None, 20, -1)
    assert error.value.code == "offset_invalid"


def test_offset_beyond_end_returns_empty_list(session):
    """FR-007: offset за концом — пустой список и верный total, не ошибка."""
    make_task(session, make_course(session))
    tasks, total = task_service.list_tasks(session, None, None, 20, 1000)
    assert (tasks, total) == ([], 1)


# ---------- одна задача, изменение, удаление (FR-009 – FR-012) ----------


def test_get_unknown_task_raises_not_found(session):
    """FR-009: несуществующая задача — task_not_found."""
    with pytest.raises(NotFoundError) as error:
        task_service.get_task(session, uuid.uuid4())
    assert error.value.code == "task_not_found"


def test_update_changes_only_given_fields(session):
    """FR-010: PATCH меняет только переданное и обновляет updated_at."""
    task = make_task(session, make_course(session), title="Лаба", description="Отчёт")
    new_due = datetime(2026, 12, 25, 18, 0, tzinfo=UTC)
    updated = task_service.update_task(session, task.id, TaskUpdate(due_at=new_due))
    assert updated.due_at == new_due
    assert (updated.title, updated.description) == ("Лаба", "Отчёт")
    assert updated.updated_at >= task.updated_at


def test_empty_update_changes_nothing(session):
    """FR-010 (PRD 1.1): пустое тело — 200 без изменений, updated_at прежний."""
    task = make_task(session, make_course(session))
    same = task_service.update_task(session, task.id, TaskUpdate())
    assert same == task


def test_update_with_null_due_at_removes_deadline(session):
    """FR-010: due_at = null убирает срок."""
    task = make_task(session, make_course(session), due_at=datetime(2026, 12, 20, tzinfo=UTC))
    updated = task_service.update_task(session, task.id, TaskUpdate(due_at=None))
    assert updated.due_at is None


@pytest.mark.parametrize("field", ["title", "status", "course_id"])
def test_null_for_required_field_fails(field):
    """FR-010 (PRD 1.1): null недопустим для title, status, course_id."""
    with pytest.raises(ValidationError):
        TaskUpdate.model_validate({field: None})


def test_move_task_to_unknown_course_fails(session):
    task = make_task(session, make_course(session))
    with pytest.raises(ValidationFailedError):
        task_service.update_task(session, task.id, TaskUpdate(course_id=uuid.uuid4()))


def test_marking_overdue_task_done_clears_overdue(session):
    """FR-011 + FR-013: выполненная задача не бывает просроченной."""
    task = make_task(session, make_course(session), due_at=datetime(2020, 1, 1, tzinfo=UTC))
    done = task_service.update_task(session, task.id, TaskUpdate(status=TaskStatus.done))
    assert (done.status, done.is_overdue) == (TaskStatus.done, False)


def test_delete_task_twice_raises_not_found(session):
    """FR-012: удаление существующей задачи, повторное — task_not_found."""
    task = make_task(session, make_course(session))
    task_service.delete_task(session, task.id)
    with pytest.raises(NotFoundError):
        task_service.delete_task(session, task.id)


# ---------- признак просрочки (FR-013) ----------


@pytest.mark.parametrize(
    ("due_at", "status", "expected"),
    [
        (NOW - timedelta(minutes=1), "todo", True),
        (NOW - timedelta(minutes=1), "in_progress", True),
        (NOW, "todo", False),  # граница: ровно «сейчас» — ещё не просрочена
        (NOW + timedelta(minutes=1), "todo", False),
        (NOW - timedelta(days=1), "done", False),
        (None, "todo", False),
    ],
)
def test_is_overdue_rule(due_at, status, expected):
    """FR-013: просрочена, только если срок строго раньше «сейчас» и статус не done."""
    assert task_service.is_overdue(Task(due_at=due_at, status=status), NOW) is expected


# ---------- дисциплины (FR-001 – FR-004) ----------


def test_course_name_is_unique_ignoring_case_and_spaces(session):
    """FR-001 (PRD 1.1): «Физика», «физика» и « Физика » — одно название."""
    make_course(session, "Физика")
    for name in ("физика", "  ФИЗИКА  "):
        with pytest.raises(ConflictError) as error:
            make_course(session, name)
        assert error.value.code == "course_name_taken"


def test_course_name_over_100_chars_fails():
    with pytest.raises(ValidationError):
        CourseCreate(name="я" * 101)


def test_courses_are_sorted_ignoring_case_with_task_count(session):
    """FR-002: сортировка без учёта регистра и число задач у каждой дисциплины."""
    physics = make_course(session, "физика")
    make_course(session, "Алгебра")
    make_task(session, physics)
    make_task(session, physics)
    courses, total = course_service.list_courses(session, 20, 0)
    assert [(c.name, c.task_count) for c in courses] == [("Алгебра", 0), ("физика", 2)]
    assert total == 2


def test_rename_course(session):
    """FR-003: переименование."""
    course = make_course(session, "Физ-ра")
    renamed = course_service.rename_course(session, course.id, CourseUpdate(name="Физкультура"))
    assert renamed.name == "Физкультура"


def test_rename_course_to_own_name_in_other_case_is_allowed(session):
    """FR-003: смена регистра своего же названия — не конфликт."""
    course = make_course(session, "физика")
    renamed = course_service.rename_course(session, course.id, CourseUpdate(name="Физика"))
    assert renamed.name == "Физика"


def test_rename_course_to_taken_name_fails(session):
    """FR-003: название другой дисциплины — 409."""
    make_course(session, "Алгебра")
    course = make_course(session, "Геометрия")
    with pytest.raises(ConflictError):
        course_service.rename_course(session, course.id, CourseUpdate(name="алгебра"))


def test_delete_course_with_tasks_is_forbidden(session):
    """FR-004: дисциплину с задачами удалить нельзя, она остаётся в списке."""
    course = make_course(session)
    make_task(session, course)
    with pytest.raises(ConflictError) as error:
        course_service.delete_course(session, course.id)
    assert error.value.code == "course_has_tasks"
    assert course_service.list_courses(session, 20, 0)[1] == 1


def test_delete_empty_course(session):
    """FR-004: пустая дисциплина удаляется, повторное удаление — 404."""
    course = make_course(session)
    course_service.delete_course(session, course.id)
    with pytest.raises(NotFoundError):
        course_service.delete_course(session, course.id)


def test_database_also_forbids_deleting_course_with_tasks(session):
    """FR-004: защита на уровне БД — RESTRICT срабатывает, даже если обойти сервис."""
    course = make_course(session)
    make_task(session, course)
    with pytest.raises(IntegrityError):
        session.execute(text("DELETE FROM courses WHERE id = :id"), {"id": str(course.id)})
    session.rollback()


# ---------- сводка (FR-014) ----------


def test_summary_counts_and_upcoming(session):
    """FR-014: счётчики, просроченные и до 5 ближайших невыполненных по возрастанию срока."""
    course = make_course(session)
    make_task(session, course, title="Просрочена", due_at=NOW - timedelta(days=1))
    for days in (7, 1, 3, 2, 5, 4):
        make_task(session, course, title=f"Через {days} дн.", due_at=NOW + timedelta(days=days))
    done = make_task(session, course, title="Сдана", due_at=NOW + timedelta(hours=1))
    task_service.update_task(session, done.id, TaskUpdate(status=TaskStatus.done))
    make_task(session, course, title="Без срока")

    summary = summary_service.get_summary(session, now=NOW)

    assert summary.total == 9
    assert summary.by_status.model_dump() == {"todo": 8, "in_progress": 0, "done": 1}
    assert summary.overdue == 1
    assert [task.title for task in summary.upcoming] == [
        "Через 1 дн.",
        "Через 2 дн.",
        "Через 3 дн.",
        "Через 4 дн.",
        "Через 5 дн.",
    ]


def test_summary_of_empty_database(session):
    """FR-014: без задач — нули и пустой список, а не ошибка."""
    summary = summary_service.get_summary(session, now=NOW)
    assert (summary.total, summary.overdue, summary.upcoming) == (0, 0, [])


def test_summary_task_due_exactly_now_is_upcoming_not_overdue(session):
    """FR-013 + FR-014: граница «ровно сейчас» одинакова в SQL-подсчёте и в признаке задачи.

    Тест добавлен после мутационной проверки: замена < на <= в count_overdue не ловилась.
    """
    make_task(session, make_course(session), title="Ровно сейчас", due_at=NOW)
    summary = summary_service.get_summary(session, now=NOW)
    assert summary.overdue == 0
    assert [task.title for task in summary.upcoming] == ["Ровно сейчас"]
    assert summary.upcoming[0].is_overdue is False
