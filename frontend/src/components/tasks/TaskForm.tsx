// Форма создания и правки задачи (FR-006, FR-010, FR-011)
import { useRef, useState, type FormEvent } from 'react'
import { ApiError, errorMessage } from '../../api/client'
import type { Course, Task, TaskCreate, TaskStatus } from '../../api/types'
import { fromLocalInput, toLocalInput } from '../../utils/dates'
import { TASK_TITLE_MAX } from '../../utils/limits'
import { STATUSES, STATUS_LABELS } from '../../utils/status'
import { validateTask, type FieldErrors } from '../../utils/validation'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Select } from '../ui/Select'
import { Textarea } from '../ui/Textarea'

export type TaskFormData = TaskCreate & { status?: TaskStatus }

export interface TaskFormProps {
  courses: Course[]
  /** null — создание, задача — правка. */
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
  const titleRef = useRef<HTMLInputElement>(null)
  const courseRef = useRef<HTMLSelectElement>(null)

  function showErrors(found: FieldErrors) {
    setErrors(found)
    // фокус на первое поле с ошибкой (docs/SCREENS.md, «Ошибка валидации»)
    if (found.title) titleRef.current?.focus()
    else if (found.course_id) courseRef.current?.focus()
  }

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
    setFormError(null)
    showErrors(found)
    if (Object.keys(found).length > 0) return

    setSaving(true)
    try {
      await onSubmit(data)
    } catch (error) {
      // ошибка сервера про конкретное поле — под этим полем, остальные — над кнопками
      if (error instanceof ApiError && error.field) showErrors({ [error.field]: error.message })
      else setFormError(errorMessage(error, 'Не удалось сохранить'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Input label="Название" required value={title} onChange={setTitle} error={errors.title} hint={`До ${TASK_TITLE_MAX} символов`} inputRef={titleRef} />
      <Select
        label="Дисциплина"
        required
        value={courseId}
        placeholder="Выберите дисциплину"
        options={courses.map((course) => ({ value: course.id, label: course.name }))}
        onChange={setCourseId}
        error={errors.course_id}
        selectRef={courseRef}
      />
      <Input label="Срок" type="datetime-local" value={dueAt} onChange={setDueAt} error={errors.due_at} hint="Можно оставить пустым" />
      {task && (
        <Select
          label="Статус"
          value={status}
          options={STATUSES.map((value) => ({ value, label: STATUS_LABELS[value] }))}
          onChange={(value) => setStatus(value as TaskStatus)}
        />
      )}
      <Textarea label="Описание" value={description} onChange={setDescription} error={errors.description} />
      {formError && (
        <p className="form-error" role="alert">
          {formError}
        </p>
      )}
      <div className="form-actions">
        <Button onClick={onCancel}>Отмена</Button>
        <Button type="submit" variant="primary" loading={saving}>
          Сохранить
        </Button>
      </div>
    </form>
  )
}
