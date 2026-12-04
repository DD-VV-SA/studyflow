// Экран «Задачи»: фильтры, таблица, пагинация, создание, правка, удаление
import { useEffect, useState } from 'react'
import { api, ApiError } from '../api/client'
import type { Course, Task, TaskFilter } from '../api/types'
import { Pagination } from '../components/tasks/Pagination'
import { TaskFilters } from '../components/tasks/TaskFilters'
import { TaskForm, type TaskFormData } from '../components/tasks/TaskForm'
import { TaskTable } from '../components/tasks/TaskTable'

const LIMIT = 20

interface Query {
  filter: TaskFilter
  offset: number
  version: number // растёт при «Повторить» и после сохранения — чтобы перезагрузить ту же страницу
}

interface TasksState {
  tasks: Task[]
  total: number
  loading: boolean
  error: string | null
}

export function TasksPage() {
  const [query, setQuery] = useState<Query>({ filter: {}, offset: 0, version: 0 })
  const [state, setState] = useState<TasksState>({ tasks: [], total: 0, loading: true, error: null })
  const [courses, setCourses] = useState<Course[]>([])
  const [coursesLoading, setCoursesLoading] = useState(true)
  const [editing, setEditing] = useState<Task | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Task | null>(null)

  useEffect(() => {
    // active защищает от гонки: ответ на старый фильтр не перезапишет новый список
    let active = true
    api.listTasks(query.filter, LIMIT, query.offset).then(
      (page) => active && setState({ tasks: page.items, total: page.total, loading: false, error: null }),
      (e: unknown) =>
        active &&
        setState((s) => ({ ...s, loading: false, error: e instanceof ApiError ? e.message : 'Не удалось загрузить задачи' })),
    )
    return () => {
      active = false
    }
  }, [query])

  useEffect(() => {
    api
      .listCourses()
      .then((page) => setCourses(page.items))
      .catch(() => setCourses([]))
      .finally(() => setCoursesLoading(false))
  }, [])

  function load(next: Partial<Omit<Query, 'version'>> = {}) {
    setState((s) => ({ ...s, loading: true, error: null }))
    setQuery((q) => ({ ...q, ...next, version: q.version + 1 }))
  }

  function changeFilter(filter: TaskFilter) {
    load({ filter, offset: 0 })
  }

  async function save(data: TaskFormData) {
    if (editing === 'new') await api.createTask(data)
    else if (editing) await api.updateTask(editing.id, data)
    setEditing(null)
    load()
  }

  async function confirmDelete() {
    if (!deleting) return
    await api.deleteTask(deleting.id)
    setDeleting(null)
    load()
  }

  return (
    <section>
      <div className="page-header">
        <h1>Задачи</h1>
        <button type="button" onClick={() => setEditing('new')}>
          + Добавить задачу
        </button>
      </div>
      <TaskFilters courses={courses} coursesLoading={coursesLoading} value={query.filter} onChange={changeFilter} />
      <TaskTable
        tasks={state.tasks}
        courses={courses}
        loading={state.loading}
        error={state.error}
        filtered={Boolean(query.filter.course_id || query.filter.status)}
        onRetry={() => load()}
        onCreate={() => setEditing('new')}
        onResetFilters={() => changeFilter({})}
        onEdit={setEditing}
        onDelete={setDeleting}
      />
      {!state.loading && !state.error && (
        <Pagination total={state.total} limit={LIMIT} offset={query.offset} onChange={(offset) => load({ offset })} />
      )}

      {editing && (
        <div className="overlay">
          <div className="dialog" role="dialog" aria-modal="true">
            <TaskForm
              courses={courses}
              task={editing === 'new' ? null : editing}
              onSubmit={save}
              onCancel={() => setEditing(null)}
            />
          </div>
        </div>
      )}
      {deleting && (
        <div className="overlay">
          <div className="dialog" role="alertdialog" aria-modal="true">
            <p>Удалить задачу «{deleting.title}»?</p>
            <button type="button" onClick={() => setDeleting(null)}>
              Отмена
            </button>
            <button type="button" onClick={confirmDelete}>
              Удалить
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
