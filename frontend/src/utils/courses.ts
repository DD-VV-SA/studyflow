// Название дисциплины по id — один раз строим словарь вместо поиска по массиву для каждой строки
import type { Course } from '../api/types'

export function courseNames(courses: Course[]): Map<string, string> {
  return new Map(courses.map((course) => [course.id, course.name]))
}
