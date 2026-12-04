// Таблица задач. Загрузка, пустота и ошибка — отдельные компоненты, выбор по пропсам
import type { Course, Task } from '../../api/types'
import { courseNames } from '../../utils/courses'
import { formatDate } from '../../utils/dates'
import { EmptyState } from '../states/EmptyState'
import { ErrorState } from '../states/ErrorState'
import { LoadingState } from '../states/LoadingState'
import { Button } from '../ui/Button'
import { StatusBadge } from './StatusBadge'

export interface TaskTableProps {
  tasks: Task[]
  courses: Course[]
  loading: boolean
  error: string | null
  /** Включён ли хоть один фильтр: «ничего не найдено» и «задач нет» — разные состояния. */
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

  const names = courseNames(courses)
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th scope="col">Название</th>
            <th scope="col">Дисциплина</th>
            <th scope="col">Срок</th>
            <th scope="col">Статус</th>
            <th scope="col">
              <span className="visually-hidden">Действия</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <tr key={task.id}>
              <td>{task.title}</td>
              <td>{names.get(task.course_id) ?? '—'}</td>
              <td>{formatDate(task.due_at)}</td>
              <td>
                <StatusBadge task={task} />
              </td>
              <td>
                <div className="table__actions">
                  <Button size="sm" onClick={() => props.onEdit(task)} aria-label={`Изменить «${task.title}»`}>
                    Изменить
                  </Button>
                  <Button size="sm" onClick={() => props.onDelete(task)} aria-label={`Удалить «${task.title}»`}>
                    Удалить
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
