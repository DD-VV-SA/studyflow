import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Modal } from '../Modal'

function renderModal(open: boolean, onClose = vi.fn()) {
  render(
    <Modal open={open} title="Новая задача" onClose={onClose}>
      <input aria-label="Первое поле" />
      <button type="button">Последняя кнопка</button>
    </Modal>,
  )
  return onClose
}

describe('Modal', () => {
  it('закрытое окно ничего не рендерит', () => {
    renderModal(false)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('открытое окно подписано заголовком и ставит фокус внутрь', () => {
    renderModal(true)
    expect(screen.getByRole('dialog', { name: 'Новая задача' })).toBeInTheDocument()
    expect(screen.getByLabelText('Первое поле')).toHaveFocus()
  })

  it('закрывается по Esc', async () => {
    const onClose = renderModal(true)
    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('закрывается по Esc, даже если фокус ушёл из окна (кнопка стала disabled)', async () => {
    const onClose = renderModal(true)
    ;(document.activeElement as HTMLElement).blur()
    expect(document.body).toHaveFocus()
    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('закрывается по клику на фон, но не по клику внутри', async () => {
    const onClose = renderModal(true)
    await userEvent.click(screen.getByLabelText('Первое поле'))
    expect(onClose).not.toHaveBeenCalled()
    await userEvent.click(screen.getByTestId('modal-overlay'))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('Tab с последнего элемента возвращает фокус на первый', async () => {
    renderModal(true)
    screen.getByRole('button', { name: 'Последняя кнопка' }).focus()
    await userEvent.tab()
    expect(screen.getByLabelText('Первое поле')).toHaveFocus()
  })
})
