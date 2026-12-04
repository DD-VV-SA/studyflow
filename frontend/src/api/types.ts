// Короткие имена типов API. Сами типы сгенерированы из docs/openapi.json (npm run gen:api),
// поэтому фронтенд и бэкенд не могут разойтись незаметно: tsc --noEmit сразу упадёт.
import type { components } from './schema'

type Schemas = components['schemas']

export type Course = Schemas['CourseOut']
export type CourseCreate = Schemas['CourseCreate']
export type CourseUpdate = Schemas['CourseUpdate']
export type Task = Schemas['TaskOut']
export type TaskCreate = Schemas['TaskCreate']
export type TaskUpdate = Schemas['TaskUpdate']
export type TaskStatus = Schemas['TaskStatus']
export type Summary = Schemas['SummaryOut']
export type ApiErrorBody = Schemas['ErrorOut']

export interface Page<T> {
  items: T[]
  total: number
}

export interface TaskFilter {
  course_id?: string
  status?: TaskStatus
}
