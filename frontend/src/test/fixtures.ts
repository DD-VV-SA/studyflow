// Тестовые данные в формате API
import type { Course, Summary, Task } from '../api/types'

export const course = (over: Partial<Course> = {}): Course => ({
  id: 'c1',
  name: 'Базы данных',
  task_count: 1,
  created_at: '2026-12-01T10:00:00Z',
  ...over,
})

export const task = (over: Partial<Task> = {}): Task => ({
  id: 't1',
  course_id: 'c1',
  title: 'Лабораторная 1',
  description: null,
  status: 'todo',
  due_at: '2026-12-20T18:00:00Z',
  is_overdue: false,
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:00:00Z',
  ...over,
})

export const summary = (over: Partial<Summary> = {}): Summary => ({
  total: 10,
  by_status: { todo: 3, in_progress: 2, done: 5 },
  overdue: 1,
  upcoming: [],
  ...over,
})
