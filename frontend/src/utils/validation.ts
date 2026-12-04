// Проверки форм по правилам PRD — до отправки на сервер
import type { TaskCreate } from '../api/types'
import { COURSE_NAME_MAX, TASK_DESCRIPTION_MAX, TASK_TITLE_MAX } from './limits'

export type FieldErrors = Partial<Record<'title' | 'course_id' | 'description' | 'due_at', string>>

/** FR-006: название 1–200 после обрезки, дисциплина обязательна, описание до 2000. */
export function validateTask(data: TaskCreate): FieldErrors {
  const errors: FieldErrors = {}
  const title = data.title.trim()
  if (title.length === 0) errors.title = 'Введите название'
  else if (title.length > TASK_TITLE_MAX) errors.title = `Название — не длиннее ${TASK_TITLE_MAX} символов`
  if (!data.course_id) errors.course_id = 'Выберите дисциплину'
  if ((data.description ?? '').length > TASK_DESCRIPTION_MAX) {
    errors.description = `Описание — не длиннее ${TASK_DESCRIPTION_MAX} символов`
  }
  return errors
}

/** FR-001, FR-003: название дисциплины 1–100 после обрезки. Возвращает текст ошибки или undefined. */
export function validateCourseName(name: string): string | undefined {
  const trimmed = name.trim()
  if (trimmed.length === 0) return 'Введите название'
  if (trimmed.length > COURSE_NAME_MAX) return `Название — не длиннее ${COURSE_NAME_MAX} символов`
  return undefined
}
