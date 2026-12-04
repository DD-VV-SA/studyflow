// Форма создания и правки задачи (FR-006, FR-010, FR-011)
import { useState, type FormEvent } from 'react'
import { ApiError } from '../../api/client'
import type { Course, Task, TaskCreate, TaskStatus } from '../../api/types'
import { fromLocalInput, toLocalInput } from '../../utils/dates'
import { STATUSES, STATUS_LABELS } from '../../utils/status'
import { validateTask, type FieldErrors } from '../../utils/validation'

export type TaskFormData = TaskCreate & { status?: TaskStatus }

export interface TaskFormProps {
  courses: Course[]
  task: Task | null
  onSubmit: (data: TaskFormData) => Promise<void>
  onCancel: () => void
}

export function TaskForm({ courses, task, onSubmit, onCancel }: TaskFormProps) {
  const [title, setTitle] = useState(task?.title ?? '')
  const [courseId, setCourseId] = useState(task?.course_id ?? '')
  const [dueAt, setDueAt] = useState(toLocalInput(task?.due_at ?? null))
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? 'todo')
  const [description, setDescription] = useState(task?.description ?? '')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const data: TaskFormData = {
      title: title.trim(),
      course_id: courseId,
      due_at: fromLocalInput(dueAt),
      description: description.trim() || null,
      ...(task ? { status } : {}),
    }
    const found = validateTask(data)
    setErrors(found)
    setFormError(null)
    if (Object.keys(found).length > 0) return

    setSaving(true)
    try {
      await onSubmit(data)
    } catch (error) {
      // ошибки сервера показываем у своего поля, остальные — над кнопками
      if (error instanceof ApiError && error.field) setErrors({ [error.field]: error.message })
      else setFormError(error instanceof Error ? error.message : 'Не удалось сохранить')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <h2>{task ? 'Изменить задачу' : 'Новая задача'}</h2>
      <label>
        Название *
        <input value={title} onChange={(e) => setTitle(e.target.value)} aria-invalid={Boolean(errors.title)} />
      </label>
      {errors.title && <p className="field-error">{errors.title}</p>}

      <label>
        Дисциплина *
        <select value={courseId} onChange={(e) => setCourseId(e.target.value)} aria-invalid={Boolean(errors.course_id)}>
          <option value="">Выберите дисциплину</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.name}
            </option>
          ))}
        </select>
      </label>
      {errors.course_id && <p className="field-error">{errors.course_id}</p>}

      <label>
        Срок
        <input type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} />
      </label>
      {errors.due_at && <p className="field-error">{errors.due_at}</p>}

      {task && (
        <label>
          Статус
          <select value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {STATUS_LABELS[value]}
              </option>
            ))}
          </select>
        </label>
      )}

      <label>
        Описание
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
      </label>
      {errors.description && <p className="field-error">{errors.description}</p>}

      {formError && <p className="field-error" role="alert">{formError}</p>}
      <div className="form-actions">
        <button type="button" onClick={onCancel}>
          Отмена
        </button>
        <button type="submit" disabled={saving}>
          {saving ? 'Сохранение…' : 'Сохранить'}
        </button>
      </div>
    </form>
  )
}
