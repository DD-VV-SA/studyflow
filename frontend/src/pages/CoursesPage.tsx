// Экран «Дисциплины»: добавление, переименование, удаление (FR-001 – FR-004)
import { useRef, useState } from 'react'
import { api } from '../api/client'
import type { Course } from '../api/types'
import { CourseForm } from '../components/courses/CourseForm'
import { CourseTable } from '../components/courses/CourseTable'
import { RenameCourseDialog } from '../components/courses/RenameCourseDialog'
import { EmptyState } from '../components/states/EmptyState'
import { ErrorState } from '../components/states/ErrorState'
import { LoadingState } from '../components/states/LoadingState'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { useCourses } from '../hooks/useCourses'

export function CoursesPage() {
  const courses = useCourses()
  const [renaming, setRenaming] = useState<Course | null>(null)
  const [deleting, setDeleting] = useState<Course | null>(null)
  const addRef = useRef<HTMLInputElement>(null)

  async function add(name: string) {
    await api.createCourse({ name })
    courses.reload()
  }

  async function rename(course: Course, name: string) {
    await api.renameCourse(course.id, { name })
    setRenaming(null)
    courses.reload()
  }

  async function remove() {
    if (!deleting) return
    await api.deleteCourse(deleting.id) // 409 course_has_tasks покажет ConfirmDialog
    setDeleting(null)
    courses.reload()
  }

  const list = courses.data?.items ?? []
  const ready = !courses.loading && !courses.error
  return (
    <section>
      <div className="page-header">
        <h1>Дисциплины</h1>
      </div>
      <CourseForm onSubmit={add} inputRef={addRef} />
      {courses.loading && <LoadingState text="Загрузка дисциплин…" />}
      {courses.error && <ErrorState message={courses.error} onRetry={courses.reload} />}
      {ready && list.length === 0 && (
        <EmptyState title="Дисциплин пока нет" actionLabel="Добавить первую" onAction={() => addRef.current?.focus()} />
      )}
      {ready && list.length > 0 && <CourseTable courses={list} onRename={setRenaming} onDelete={setDeleting} />}

      <RenameCourseDialog course={renaming} onRename={rename} onClose={() => setRenaming(null)} />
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
