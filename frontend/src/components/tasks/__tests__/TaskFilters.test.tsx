import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { course } from '../../../test/fixtures'
import { TaskFilters } from '../TaskFilters'

describe('TaskFilters', () => {
  it('смена статуса вызывает колбэк с правильным значением', async () => {
    const onChange = vi.fn()
    render(<TaskFilters courses={[course()]} coursesLoading={false} value={{ course_id: 'c1' }} onChange={onChange} />)
    await userEvent.selectOptions(screen.getByLabelText('Статус'), 'done')
    expect(onChange).toHaveBeenCalledWith({ course_id: 'c1', status: 'done' })
  })

  it('смена дисциплины и сброс', async () => {
    const onChange = vi.fn()
    render(<TaskFilters courses={[course()]} coursesLoading={false} value={{}} onChange={onChange} />)
    await userEvent.selectOptions(screen.getByLabelText('Дисциплина'), 'c1')
    expect(onChange).toHaveBeenLastCalledWith({ course_id: 'c1' })
    await userEvent.click(screen.getByRole('button', { name: 'Сбросить' }))
    expect(onChange).toHaveBeenLastCalledWith({})
  })

  it('пока дисциплины грузятся, фильтр недоступен и пишет «Загрузка…»', () => {
    render(<TaskFilters courses={[]} coursesLoading value={{}} onChange={() => {}} />)
    expect(screen.getByLabelText('Дисциплина')).toBeDisabled()
    expect(screen.getByRole('option', { name: 'Загрузка…' })).toBeInTheDocument()
  })
})
