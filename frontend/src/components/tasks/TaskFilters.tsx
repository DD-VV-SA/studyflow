// Фильтры по дисциплине и статусу (FR-005, FR-008)
import type { Course, TaskFilter, TaskStatus } from '../../api/types'
import { STATUSES, STATUS_LABELS } from '../../utils/status'

export interface TaskFiltersProps {
  courses: Course[]
  coursesLoading: boolean
  value: TaskFilter
  onChange: (value: TaskFilter) => void
}

export function TaskFilters({ courses, coursesLoading, value, onChange }: TaskFiltersProps) {
  return (
    <div className="filters">
      <label>
        Дисциплина{' '}
        <select
          value={value.course_id ?? ''}
          disabled={coursesLoading}
          onChange={(event) => onChange({ ...value, course_id: event.target.value || undefined })}
        >
          <option value="">{coursesLoading ? 'Загрузка…' : 'Все дисциплины'}</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Статус{' '}
        <select
          value={value.status ?? ''}
          onChange={(event) =>
            onChange({ ...value, status: (event.target.value || undefined) as TaskStatus | undefined })
          }
        >
          <option value="">Все статусы</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </label>
      <button type="button" onClick={() => onChange({})}>
        Сбросить
      </button>
    </div>
  )
}
