import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../../api/client'
import { course } from '../../../test/fixtures'
import { RenameCourseDialog } from '../RenameCourseDialog'

describe('RenameCourseDialog', () => {
  it('пустое название не отправляется на сервер', async () => {
    const onRename = vi.fn()
    render(<RenameCourseDialog course={course()} onRename={onRename} onClose={() => {}} />)
    await userEvent.clear(screen.getByLabelText(/Новое название/))
    await userEvent.click(screen.getByRole('button', { name: 'Сохранить' }))
    expect(screen.getByText('Введите название')).toBeInTheDocument()
    expect(onRename).not.toHaveBeenCalled()
  })

  it('409 от сервера показывается под полем', async () => {
    const onRename = vi.fn().mockRejectedValue(new ApiError(409, 'course_name_taken', 'Дисциплина с таким названием уже есть'))
    render(<RenameCourseDialog course={course()} onRename={onRename} onClose={() => {}} />)
    await userEvent.clear(screen.getByLabelText(/Новое название/))
    await userEvent.type(screen.getByLabelText(/Новое название/), 'История')
    await userEvent.click(screen.getByRole('button', { name: 'Сохранить' }))
    expect(onRename).toHaveBeenCalledWith(course(), 'История')
    expect(await screen.findByText('Дисциплина с таким названием уже есть')).toHaveClass('field__error')
  })
})
