// Экран «Задачи»: фильтры, таблица, пагинация, создание, правка, удаление
import { useState } from 'react'
import { api } from '../api/client'
import type { Task, TaskFilter } from '../api/types'
import { EmptyState } from '../components/states/EmptyState'
import { Pagination } from '../components/tasks/Pagination'
import { TaskFilters } from '../components/tasks/TaskFilters'
import { TaskForm, type TaskFormData } from '../components/tasks/TaskForm'
import { TaskTable } from '../components/tasks/TaskTable'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { Modal } from '../components/ui/Modal'
import { useRemote } from '../hooks/useRemote'

export const PAGE_SIZE = 20

interface TasksQuery {
  filter: TaskFilter
  offset: number
}

const fetchTasks = (q: TasksQuery) => api.listTasks(q.filter, PAGE_SIZE, q.offset)
const fetchCourses = () => api.listCourses()
const NO_PARAMS = null

export function TasksPage({ onOpenCourses }: { onOpenCourses: () => void }) {
  const [query, setQuery] = useState<TasksQuery>({ filter: {}, offset: 0 })
  const tasks = useRemote(fetchTasks, query)
  const courses = useRemote(fetchCourses, NO_PARAMS)
  const [editing, setEditing] = useState<Task | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Task | null>(null)

  const courseList = courses.data?.items ?? []
  const filtered = Boolean(query.filter.course_id || query.filter.status)

  async function save(data: TaskFormData) {
    if (editing === 'new') await api.createTask(data)
    else if (editing) await api.updateTask(editing.id, data)
    setEditing(null)
    tasks.reload()
    courses.reload() // меняется task_count дисциплин
  }

  async function remove() {
    if (!deleting) return
    await api.deleteTask(deleting.id)
    setDeleting(null)
    // удалили последнюю задачу на странице — переходим на предыдущую, а не показываем «пусто»
    const lastOnPage = tasks.data?.items.length === 1 && query.offset > 0
    if (lastOnPage) setQuery({ ...query, offset: query.offset - PAGE_SIZE })
    else tasks.reload()
    courses.reload()
  }

  // без дисциплин задачу не создать — подсказываем, что делать сначала
  const noCourses = !courses.loading && !courses.error && courseList.length === 0

  return (
    <section>
      <div className="page-header">
        <h1>Задачи</h1>
        <Button variant="primary" onClick={() => setEditing('new')} disabled={noCourses}>
          + Добавить задачу
        </Button>
      </div>
      {noCourses ? (
        <EmptyState title="Сначала добавьте дисциплину" actionLabel="К дисциплинам" onAction={onOpenCourses} />
      ) : (
        <>
          <TaskFilters
            courses={courseList}
            coursesLoading={courses.loading}
            value={query.filter}
            onChange={(filter) => setQuery({ filter, offset: 0 })}
          />
          <TaskTable
            tasks={tasks.data?.items ?? []}
            courses={courseList}
            loading={tasks.loading}
            error={tasks.error}
            filtered={filtered}
            onRetry={tasks.reload}
            onCreate={() => setEditing('new')}
            onResetFilters={() => setQuery({ filter: {}, offset: 0 })}
            onEdit={setEditing}
            onDelete={setDeleting}
          />
          {!tasks.loading && !tasks.error && (
            <Pagination
              total={tasks.data?.total ?? 0}
              limit={PAGE_SIZE}
              offset={query.offset}
              onChange={(offset) => setQuery({ ...query, offset })}
            />
          )}
        </>
      )}

      <Modal open={editing !== null} title={editing === 'new' ? 'Новая задача' : 'Изменить задачу'} onClose={() => setEditing(null)}>
        {editing && (
          <TaskForm courses={courseList} task={editing === 'new' ? null : editing} onSubmit={save} onCancel={() => setEditing(null)} />
        )}
      </Modal>
      <ConfirmDialog
        open={deleting !== null}
        title="Удалить задачу?"
        message={`Задача «${deleting?.title ?? ''}» будет удалена без возможности восстановления.`}
        confirmLabel="Удалить"
        onConfirm={remove}
        onCancel={() => setDeleting(null)}
      />
    </section>
  )
}
