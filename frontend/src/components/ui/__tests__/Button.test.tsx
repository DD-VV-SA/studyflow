import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from '../Button'

describe('Button', () => {
  it('рендерится с текстом', () => {
    render(<Button>Сохранить</Button>)
    expect(screen.getByRole('button', { name: 'Сохранить' })).toBeInTheDocument()
  })

  it('вызывает onClick', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Сохранить</Button>)
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('disabled блокирует клик', async () => {
    const onClick = vi.fn()
    render(
      <Button onClick={onClick} disabled>
        Сохранить
      </Button>,
    )
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).not.toHaveBeenCalled()
  })

  it('при загрузке недоступна и ставит aria-busy', async () => {
    const onClick = vi.fn()
    render(
      <Button onClick={onClick} loading>
        Сохранить
      </Button>,
    )
    const button = screen.getByRole('button')
    expect(button).toHaveAttribute('aria-busy', 'true')
    expect(button).toBeDisabled()
    await userEvent.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })
})
