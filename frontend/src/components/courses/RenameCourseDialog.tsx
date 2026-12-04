// Переименование дисциплины (FR-003): те же проверки названия, что при добавлении
import { useState, type FormEvent } from 'react'
import { errorMessage } from '../../api/client'
import type { Course } from '../../api/types'
import { validateCourseName } from '../../utils/validation'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Modal } from '../ui/Modal'

export interface RenameCourseDialogProps {
  course: Course | null
  onRename: (course: Course, name: string) => Promise<void>
  onClose: () => void
}

export function RenameCourseDialog({ course, onRename, onClose }: RenameCourseDialogProps) {
  return (
    <Modal open={course !== null} title="Переименовать дисциплину" onClose={onClose}>
      {/* key: при открытии для другой дисциплины форма начинается с её названия */}
      {course && <RenameForm key={course.id} course={course} onRename={onRename} onClose={onClose} />}
    </Modal>
  )
}

function RenameForm({ course, onRename, onClose }: { course: Course } & Omit<RenameCourseDialogProps, 'course'>) {
  const [name, setName] = useState(course.name)
  const [error, setError] = useState<string | undefined>()
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    const invalid = validateCourseName(name)
    if (invalid) return setError(invalid)
    setSaving(true)
    try {
      await onRename(course, name.trim())
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <Input label="Новое название" required value={name} onChange={setName} error={error} />
      <div className="form-actions">
        <Button onClick={onClose}>Отмена</Button>
        <Button type="submit" variant="primary" loading={saving}>
          Сохранить
        </Button>
      </div>
    </form>
  )
}
