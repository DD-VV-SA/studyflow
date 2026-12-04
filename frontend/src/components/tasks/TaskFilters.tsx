// Фильтры по дисциплине и статусу (FR-005, FR-008)
import type { Course, TaskFilter, TaskStatus } from '../../api/types'
import { STATUSES, STATUS_LABELS } from '../../utils/status'
import { Button } from '../ui/Button'
import { Select } from '../ui/Select'

export interface TaskFiltersProps {
  courses: Course[]
  coursesLoading: boolean
  value: TaskFilter
  onChange: (value: TaskFilter) => void
}

export function TaskFilters({ courses, coursesLoading, value, onChange }: TaskFiltersProps) {
  return (
    <div className="filters">
      <Select
        label="Дисциплина"
        value={value.course_id ?? ''}
        placeholder={coursesLoading ? 'Загрузка…' : 'Все дисциплины'}
        disabled={coursesLoading}
        options={courses.map((course) => ({ value: course.id, label: course.name }))}
        onChange={(courseId) => onChange({ ...value, course_id: courseId || undefined })}
      />
      <Select
        label="Статус"
        value={value.status ?? ''}
        placeholder="Все статусы"
        options={STATUSES.map((status) => ({ value: status, label: STATUS_LABELS[status] }))}
        onChange={(status) => onChange({ ...value, status: (status || undefined) as TaskStatus | undefined })}
      />
      <Button onClick={() => onChange({})}>Сбросить</Button>
    </div>
  )
}
