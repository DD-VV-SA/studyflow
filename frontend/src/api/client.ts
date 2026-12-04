// HTTP-клиент к бэкенду: таймаут, разбор ошибок {detail, code}, по методу на эндпоинт
import type { Course, Page, Task, TaskCreate, TaskFilter, TaskUpdate } from './types'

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
    // коды вида title_invalid относятся к полю title
    this.field = code.endsWith('_invalid') ? code.slice(0, -'_invalid'.length) : null
  }
}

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
    // сеть недоступна, сервер выключен или истёк таймаут
    throw new ApiError(0, 'network_error', 'Нет связи с сервером')
  } finally {
    clearTimeout(timer)
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    const message = response.status === 404 ? 'Не найдено' : (body?.detail ?? 'Ошибка сервера')
    throw new ApiError(response.status, body?.code ?? 'unknown_error', message)
  }
  return response
}

function query(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value))
  }
  return search.toString()
}

async function getPage<T>(path: string): Promise<Page<T>> {
  const response = await request(path)
  return { items: (await response.json()) as T[], total: Number(response.headers.get('X-Total-Count') ?? 0) }
}

export const api = {
  listCourses: (limit = 100, offset = 0) => getPage<Course>(`/api/courses?${query({ limit, offset })}`),

  listTasks: (filter: TaskFilter, limit: number, offset: number) =>
    getPage<Task>(`/api/tasks?${query({ ...filter, limit, offset })}`),

  createTask: async (data: TaskCreate): Promise<Task> =>
    (await request('/api/tasks', { method: 'POST', body: JSON.stringify(data) })).json(),

  updateTask: async (id: string, data: TaskUpdate): Promise<Task> =>
    (await request(`/api/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(data) })).json(),

  deleteTask: async (id: string): Promise<void> => {
    await request(`/api/tasks/${id}`, { method: 'DELETE' })
  },
}
