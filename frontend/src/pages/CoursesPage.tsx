// Экран «Дисциплины»: добавление, переименование, удаление (FR-001 – FR-004)
import { useRef, useState, type FormEvent } from 'react'
import { api, errorMessage } from '../api/client'
import type { Course } from '../api/types'
import { CourseForm } from '../components/courses/CourseForm'
import { CourseTable } from '../components/courses/CourseTable'
import { EmptyState } from '../components/states/EmptyState'
import { ErrorState } from '../components/states/ErrorState'
import { LoadingState } from '../components/states/LoadingState'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { Input } from '../components/ui/Input'
import { Modal } from '../components/ui/Modal'
import { useRemote } from '../hooks/useRemote'

const fetchCourses = () => api.listCourses()
const NO_PARAMS = null

export function CoursesPage() {
  const courses = useRemote(fetchCourses, NO_PARAMS)
  const [renaming, setRenaming] = useState<Course | null>(null)
  const [newName, setNewName] = useState('')
  const [renameError, setRenameError] = useState<string | undefined>()
  const [deleting, setDeleting] = useState<Course | null>(null)
  const addRef = useRef<HTMLInputElement>(null)

  async function add(name: string) {
    await api.createCourse({ name })
    courses.reload()
  }

  function startRename(course: Course) {
    setRenaming(course)
    setNewName(course.name)
    setRenameError(undefined)
  }

  async function rename(event: FormEvent) {
    event.preventDefault()
    if (!renaming) return
    try {
      await api.renameCourse(renaming.id, { name: newName.trim() })
      setRenaming(null)
      courses.reload()
    } catch (e) {
      setRenameError(errorMessage(e))
    }
  }

  async function remove() {
    if (!deleting) return
    await api.deleteCourse(deleting.id) // 409 course_has_tasks покажет ConfirmDialog
    setDeleting(null)
    courses.reload()
  }

  const list = courses.data?.items ?? []
  return (
    <section>
      <div className="page-header">
        <h1>Дисциплины</h1>
      </div>
      <CourseForm onSubmit={add} inputRef={addRef} />
      {courses.loading && <LoadingState text="Загрузка дисциплин…" />}
      {courses.error && <ErrorState message={courses.error} onRetry={courses.reload} />}
      {!courses.loading && !courses.error && list.length === 0 && (
        <EmptyState title="Дисциплин пока нет" actionLabel="Добавить первую" onAction={() => addRef.current?.focus()} />
      )}
      {!courses.loading && !courses.error && list.length > 0 && (
        <CourseTable courses={list} onRename={startRename} onDelete={setDeleting} />
      )}

      <Modal open={renaming !== null} title="Переименовать дисциплину" onClose={() => setRenaming(null)}>
        <form onSubmit={rename} noValidate>
          <Input label="Новое название" required value={newName} onChange={setNewName} error={renameError} />
          <div className="form-actions">
            <Button onClick={() => setRenaming(null)}>Отмена</Button>
            <Button type="submit" variant="primary">
              Сохранить
            </Button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog
        open={deleting !== null}
        title="Удалить дисциплину?"
        message={`Дисциплина «${deleting?.name ?? ''}» будет удалена.`}
        confirmLabel="Удалить"
        onConfirm={remove}
        onCancel={() => setDeleting(null)}
      />
    </section>
  )
}
