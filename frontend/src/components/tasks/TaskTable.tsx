// Таблица задач. Состояния загрузки, пустоты и ошибки задаются пропсами
import type { Course, Task } from '../../api/types'
import { formatDate } from '../../utils/dates'
import { STATUS_LABELS } from '../../utils/status'
import { EmptyState } from '../states/EmptyState'
import { ErrorState } from '../states/ErrorState'
import { LoadingState } from '../states/LoadingState'

export interface TaskTableProps {
  tasks: Task[]
  courses: Course[]
  loading: boolean
  error: string | null
  filtered: boolean
  onRetry: () => void
  onCreate: () => void
  onResetFilters: () => void
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
}

export function TaskTable(props: TaskTableProps) {
  const { tasks, courses, loading, error, filtered } = props
  if (loading) return <LoadingState text="Загрузка задач…" />
  if (error) return <ErrorState message={error} onRetry={props.onRetry} />
  if (tasks.length === 0 && filtered) {
    return <EmptyState title="Ничего не найдено" actionLabel="Сбросить фильтры" onAction={props.onResetFilters} />
  }
  if (tasks.length === 0) {
    return <EmptyState title="Задач пока нет" actionLabel="Добавить задачу" onAction={props.onCreate} />
  }

  const courseName = (id: string) => courses.find((course) => course.id === id)?.name ?? '—'
  return (
    <table className="table">
      <thead>
        <tr>
          <th>Название</th>
          <th>Дисциплина</th>
          <th>Срок</th>
          <th>Статус</th>
          <th aria-label="Действия" />
        </tr>
      </thead>
      <tbody>
        {tasks.map((task) => (
          <tr key={task.id}>
            <td>{task.title}</td>
            <td>{courseName(task.course_id)}</td>
            <td>{formatDate(task.due_at)}</td>
            <td>{STATUS_LABELS[task.status]}</td>
            <td>
              <button type="button" onClick={() => props.onEdit(task)} aria-label={`Изменить «${task.title}»`}>
                Изменить
              </button>
              <button type="button" onClick={() => props.onDelete(task)} aria-label={`Удалить «${task.title}»`}>
                Удалить
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
