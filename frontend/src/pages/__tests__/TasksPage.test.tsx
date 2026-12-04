import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError } from '../../api/client'
import { course, task } from '../../test/fixtures'
import { TasksPage } from '../TasksPage'

vi.mock('../../api/client', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../api/client')>()
  return { ...real, api: { listTasks: vi.fn(), listCourses: vi.fn(), deleteTask: vi.fn() } }
})

const mocked = vi.mocked(api)

describe('TasksPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocked.listCourses.mockResolvedValue({ items: [course()], total: 1 })
  })

  it('сначала загрузка, потом таблица и пагинация', async () => {
    mocked.listTasks.mockResolvedValue({ items: [task()], total: 1 })
    render(<TasksPage onOpenCourses={() => {}} />)
    expect(screen.getByText('Загрузка задач…')).toBeInTheDocument()
    expect(await screen.findByText('Лабораторная 1')).toBeInTheDocument()
    expect(screen.getByText('Показано 1–1 из 1')).toBeInTheDocument()
  })

  it('ошибка сети — «Повторить» загружает список снова', async () => {
    mocked.listTasks.mockRejectedValueOnce(new ApiError(0, 'network_error', 'Нет связи с сервером'))
    mocked.listTasks.mockResolvedValueOnce({ items: [task()], total: 1 })
    render(<TasksPage onOpenCourses={() => {}} />)
    await userEvent.click(await screen.findByRole('button', { name: 'Повторить' }))
    expect(await screen.findByText('Лабораторная 1')).toBeInTheDocument()
    expect(mocked.listTasks).toHaveBeenCalledTimes(2)
  })

  it('фильтр сбрасывает страницу на первую и уходит на сервер', async () => {
    mocked.listTasks.mockResolvedValue({ items: [task()], total: 1 })
    render(<TasksPage onOpenCourses={() => {}} />)
    await screen.findByText('Лабораторная 1')
    await userEvent.selectOptions(screen.getByLabelText('Статус'), 'done')
    expect(mocked.listTasks).toHaveBeenLastCalledWith({ status: 'done' }, 20, 0)
  })

  it('без дисциплин подсказывает сначала добавить дисциплину', async () => {
    mocked.listCourses.mockResolvedValue({ items: [], total: 0 })
    mocked.listTasks.mockResolvedValue({ items: [], total: 0 })
    const onOpenCourses = vi.fn()
    render(<TasksPage onOpenCourses={onOpenCourses} />)
    await userEvent.click(await screen.findByRole('button', { name: 'К дисциплинам' }))
    expect(onOpenCourses).toHaveBeenCalled()
  })
})
