import type { TaskStatus } from '../api/types'

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'К выполнению',
  in_progress: 'В работе',
  done: 'Выполнено',
}

export const STATUSES: TaskStatus[] = ['todo', 'in_progress', 'done']
