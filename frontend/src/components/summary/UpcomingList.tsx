// Ближайшие сроки (FR-014)
import type { Course, Task } from '../../api/types'
import { formatDate } from '../../utils/dates'
import { StatusBadge } from '../tasks/StatusBadge'

export function UpcomingList({ tasks, courses }: { tasks: Task[]; courses: Course[] }) {
  if (tasks.length === 0) return <p className="muted">Ближайших сроков нет.</p>
  const courseName = (id: string) => courses.find((course) => course.id === id)?.name ?? ''
  return (
    <ul className="upcoming">
      {tasks.map((task) => (
        <li key={task.id}>
          <span className="upcoming__date">{formatDate(task.due_at)}</span>
          <strong>{task.title}</strong>
          <span className="muted">{courseName(task.course_id)}</span>
          <StatusBadge task={task} />
        </li>
      ))}
    </ul>
  )
}
