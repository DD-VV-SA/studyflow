// Добавление дисциплины одной строкой (FR-001)
import { useState, type FormEvent, type Ref } from 'react'
import { ApiError, errorMessage } from '../../api/client'
import { validateCourseName } from '../../utils/validation'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'

export interface CourseFormProps {
  onSubmit: (name: string) => Promise<void>
  inputRef?: Ref<HTMLInputElement>
}

export function CourseForm({ onSubmit, inputRef }: CourseFormProps) {
  const [name, setName] = useState('')
  const [error, setError] = useState<string | undefined>()
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmed = name.trim()
    const invalid = validateCourseName(trimmed)
    if (invalid) return setError(invalid)
    setSaving(true)
    setError(undefined)
    try {
      await onSubmit(trimmed)
      setName('')
    } catch (e) {
      // 409 course_name_taken и 422 name_invalid показываем под полем
      setError(e instanceof ApiError && e.status < 500 ? e.message : errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="inline-form" onSubmit={handleSubmit} noValidate>
      <Input label="Название новой дисциплины" value={name} onChange={setName} error={error} inputRef={inputRef} />
      <Button type="submit" variant="primary" loading={saving}>
        Добавить
      </Button>
    </form>
  )
}
