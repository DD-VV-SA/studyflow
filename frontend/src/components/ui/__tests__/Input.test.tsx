import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Input } from '../Input'

function Controlled({ onChange }: { onChange: (value: string) => void }) {
  const [value, setValue] = useState('')
  return (
    <Input
      label="Название"
      value={value}
      onChange={(next) => {
        setValue(next)
        onChange(next)
      }}
    />
  )
}

describe('Input', () => {
  it('показывает значение и связан с подписью', () => {
    render(<Input label="Название" value="Лаба" onChange={() => {}} />)
    expect(screen.getByLabelText('Название')).toHaveValue('Лаба')
  })

  it('вызывает onChange с новым значением', async () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} />)
    await userEvent.type(screen.getByLabelText('Название'), 'аб')
    expect(onChange).toHaveBeenLastCalledWith('аб')
  })

  it('ошибка отображается и связана с полем через aria-describedby', () => {
    render(<Input label="Название" value="" onChange={() => {}} error="Введите название" hint="До 200 символов" />)
    const input = screen.getByLabelText('Название')
    const error = screen.getByText('Введите название')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input.getAttribute('aria-describedby')).toContain(error.id)
    expect(input).toHaveAccessibleDescription('До 200 символов Введите название')
  })

  it('required показывает звёздочку и ставит required', () => {
    render(<Input label="Название" value="" onChange={() => {}} required />)
    expect(screen.getByRole('textbox')).toBeRequired()
    expect(screen.getByText('*')).toBeInTheDocument()
  })
})
