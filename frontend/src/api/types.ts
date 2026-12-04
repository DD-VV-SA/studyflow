// Типы ответов API по docs/API.md. В ЛР7 их заменят типы, сгенерированные из docs/openapi.json.
export type TaskStatus = 'todo' | 'in_progress' | 'done'

export interface Course {
  id: string
  name: string
  task_count: number
  created_at: string
}

export interface Task {
  id: string
  course_id: string
  title: string
  description: string | null
  status: TaskStatus
  due_at: string | null
  created_at: string
  updated_at: string
}

export interface TaskCreate {
  title: string
  course_id: string
  description?: string | null
  due_at?: string | null
}

export type TaskUpdate = Partial<TaskCreate> & { status?: TaskStatus }

export interface Page<T> {
  items: T[]
  total: number
}

export interface TaskFilter {
  course_id?: string
  status?: TaskStatus
}
