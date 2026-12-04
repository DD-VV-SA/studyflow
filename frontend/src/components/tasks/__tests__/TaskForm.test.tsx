import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../../api/client'
import { course } from '../../../test/fixtures'
import { TaskForm } from '../TaskForm'

function renderForm(onSubmit = vi.fn().mockResolvedValue(undefined)) {
  render(<TaskForm courses={[course()]} task={null} onSubmit={onSubmit} onCancel={() => {}} />)
  return onSubmit
}

describe('TaskForm', () => {
  it('пустое обязательное поле — ошибка у поля, фокус на нём, onSubmit не вызывается', async () => {
    const onSubmit = renderForm()
    await userEvent.click(screen.getByRole('button', { name: 'Сохранить' }))
    expect(screen.getByText('Введите название')).toBeInTheDocument()
    expect(screen.getByText('Выберите дисциплину', { selector: '.field__error' })).toBeInTheDocument()
    expect(screen.getByLabelText(/Название/)).toHaveFocus()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('название из одних пробелов считается пустым', async () => {
    const onSubmit = renderForm()
    await userEvent.type(screen.getByLabelText(/Название/), '   ')
    await userEvent.selectOptions(screen.getByLabelText(/Дисциплина/), 'c1')
    await userEvent.click(screen.getByRole('button', { name: 'Сохранить' }))
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('валидная форма отправляет обрезанное название и дисциплину', async () => {
    const onSubmit = renderForm()
    await userEvent.type(screen.getByLabelText(/Название/), '  Лаба 2  ')
    await userEvent.selectOptions(screen.getByLabelText(/Дисциплина/), 'c1')
    await userEvent.click(screen.getByRole('button', { name: 'Сохранить' }))
    expect(onSubmit).toHaveBeenCalledWith({ title: 'Лаба 2', course_id: 'c1', due_at: null, description: null })
  })

  it('ошибка сервера про поле показывается рядом с этим полем', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new ApiError(422, 'title_invalid', 'Поле «title»: не длиннее 200 символов'))
    renderForm(onSubmit)
    await userEvent.type(screen.getByLabelText(/Название/), 'Лаба')
    await userEvent.selectOptions(screen.getByLabelText(/Дисциплина/), 'c1')
    await userEvent.click(screen.getByRole('button', { name: 'Сохранить' }))
    expect(await screen.findByText('Поле «title»: не длиннее 200 символов')).toHaveClass('field__error')
    expect(screen.getByLabelText(/Название/)).toHaveAttribute('aria-invalid', 'true')
  })
})
