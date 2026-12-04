// Проверки формы по правилам PRD (FR-006) — до отправки на сервер
import type { TaskCreate } from '../api/types'

export type FieldErrors = Partial<Record<'title' | 'course_id' | 'description' | 'due_at', string>>

export function validateTask(data: TaskCreate): FieldErrors {
  const errors: FieldErrors = {}
  const title = data.title.trim()
  if (title.length === 0) errors.title = 'Введите название'
  else if (title.length > 200) errors.title = 'Название — не длиннее 200 символов'
  if (!data.course_id) errors.course_id = 'Выберите дисциплину'
  if ((data.description ?? '').length > 2000) errors.description = 'Описание — не длиннее 2000 символов'
  return errors
}
