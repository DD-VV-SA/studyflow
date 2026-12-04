// HTTP-клиент к бэкенду: таймаут 10 с, разбор ошибок {detail, code}, по методу на эндпоинт
import type {
  ApiErrorBody,
  Course,
  CourseCreate,
  CourseUpdate,
  Page,
  Summary,
  Task,
  TaskCreate,
  TaskFilter,
  TaskUpdate,
} from './types'

export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'
const TIMEOUT_MS = 10_000

/** Ошибка API в удобном для интерфейса виде. field — поле формы, если ошибка про него. */
export class ApiError extends Error {
  status: number
  code: string
  field: string | null

  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
    // коды вида title_invalid относятся к полю title (FR-015)
    this.field = code.endsWith('_invalid') ? code.slice(0, -'_invalid'.length) : null
  }
}

export const NETWORK_ERROR = 'Нет связи с сервером'

async function request(path: string, init: RequestInit = {}): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  let response: Response
  try {
    response = await fetch(API_URL + path, {
      ...init,
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
    })
  } catch {
    // сервер выключен, нет сети или истёк таймаут
    throw new ApiError(0, 'network_error', NETWORK_ERROR)
  } finally {
    clearTimeout(timer)
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as ApiErrorBody | null
    const message = response.status === 404 ? 'Не найдено' : (body?.detail ?? 'Ошибка сервера')
    throw new ApiError(response.status, body?.code ?? 'unknown_error', message)
  }
  return response
}

async function json<T>(path: string, method: string, body?: unknown): Promise<T> {
  const response = await request(path, { method, body: body === undefined ? undefined : JSON.stringify(body) })
  return (await response.json()) as T
}

async function page<T>(path: string): Promise<Page<T>> {
  const response = await request(path)
  return { items: (await response.json()) as T[], total: Number(response.headers.get('X-Total-Count') ?? 0) }
}

function query(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value))
  }
  return search.toString()
}

export const api = {
  // дисциплины
  listCourses: (limit = 100, offset = 0) => page<Course>(`/api/courses?${query({ limit, offset })}`),
  createCourse: (data: CourseCreate) => json<Course>('/api/courses', 'POST', data),
  renameCourse: (id: string, data: CourseUpdate) => json<Course>(`/api/courses/${id}`, 'PATCH', data),
  deleteCourse: async (id: string) => {
    await request(`/api/courses/${id}`, { method: 'DELETE' })
  },

  // задачи
  listTasks: (filter: TaskFilter, limit: number, offset: number) =>
    page<Task>(`/api/tasks?${query({ ...filter, limit, offset })}`),
  getTask: (id: string) => json<Task>(`/api/tasks/${id}`, 'GET'),
  createTask: (data: TaskCreate) => json<Task>('/api/tasks', 'POST', data),
  updateTask: (id: string, data: TaskUpdate) => json<Task>(`/api/tasks/${id}`, 'PATCH', data),
  deleteTask: async (id: string) => {
    await request(`/api/tasks/${id}`, { method: 'DELETE' })
  },

  // сводка
  getSummary: () => json<Summary>('/api/summary', 'GET'),
}

/** Текст ошибки для показа пользователю. */
export function errorMessage(error: unknown, fallback = 'Что-то пошло не так'): string {
  return error instanceof Error ? error.message : fallback
}
