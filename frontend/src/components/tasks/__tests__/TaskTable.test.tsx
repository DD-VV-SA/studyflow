import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { course, task } from '../../../test/fixtures'
import { TaskTable, type TaskTableProps } from '../TaskTable'

function renderTable(props: Partial<TaskTableProps> = {}) {
  const handlers = { onRetry: vi.fn(), onCreate: vi.fn(), onResetFilters: vi.fn(), onEdit: vi.fn(), onDelete: vi.fn() }
  render(<TaskTable tasks={[]} courses={[course()]} loading={false} error={null} filtered={false} {...handlers} {...props} />)
  return handlers
}

describe('TaskTable', () => {
  it('отображает задачи с названием дисциплины и бейджем просрочки', () => {
    renderTable({ tasks: [task(), task({ id: 't2', title: 'Курсовая', is_overdue: true })] })
    expect(screen.getAllByRole('row')).toHaveLength(3) // заголовок + 2 задачи
    expect(screen.getByText('Курсовая')).toBeInTheDocument()
    expect(screen.getAllByText('Базы данных')).toHaveLength(2)
    expect(screen.getByText('Просрочена')).toBeInTheDocument()
  })

  it('при loading=true показывает загрузку, а не таблицу', () => {
    renderTable({ loading: true, tasks: [task()] })
    expect(screen.getByRole('status')).toHaveTextContent('Загрузка задач…')
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('пустой список без фильтров — EmptyState с кнопкой «Добавить задачу»', async () => {
    const { onCreate } = renderTable()
    expect(screen.getByText('Задач пока нет')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Добавить задачу' }))
    expect(onCreate).toHaveBeenCalled()
  })

  it('пустой список с фильтром — «Ничего не найдено» и сброс фильтров', async () => {
    const { onResetFilters } = renderTable({ filtered: true })
    expect(screen.getByText('Ничего не найдено')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Сбросить фильтры' }))
    expect(onResetFilters).toHaveBeenCalled()
  })

  it('ошибка — ErrorState с кнопкой «Повторить»', async () => {
    const { onRetry } = renderTable({ error: 'Нет связи с сервером' })
    expect(screen.getByRole('alert')).toHaveTextContent('Нет связи с сервером')
    await userEvent.click(screen.getByRole('button', { name: 'Повторить' }))
    expect(onRetry).toHaveBeenCalled()
  })

  it('кнопки действий подписаны названием задачи и передают задачу', async () => {
    const { onDelete } = renderTable({ tasks: [task()] })
    await userEvent.click(screen.getByRole('button', { name: 'Удалить «Лабораторная 1»' }))
    expect(onDelete).toHaveBeenCalledWith(task())
  })
})
