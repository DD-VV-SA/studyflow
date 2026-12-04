// Таблица дисциплин с числом задач (FR-002)
import type { Course } from '../../api/types'
import { Button } from '../ui/Button'

export interface CourseTableProps {
  courses: Course[]
  onRename: (course: Course) => void
  onDelete: (course: Course) => void
}

export function CourseTable({ courses, onRename, onDelete }: CourseTableProps) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th scope="col">Название</th>
            <th scope="col">Задач</th>
            <th scope="col">
              <span className="visually-hidden">Действия</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {courses.map((course) => (
            <tr key={course.id}>
              <td>{course.name}</td>
              <td>{course.task_count}</td>
              <td>
                <div className="table__actions">
                  <Button size="sm" onClick={() => onRename(course)} aria-label={`Переименовать «${course.name}»`}>
                    Переименовать
                  </Button>
                  <Button size="sm" onClick={() => onDelete(course)} aria-label={`Удалить «${course.name}»`}>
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
