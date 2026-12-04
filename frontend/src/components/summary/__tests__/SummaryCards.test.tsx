import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { summary } from '../../../test/fixtures'
import { SummaryCards } from '../SummaryCards'

const valueOf = (title: string) => within(screen.getByRole('heading', { name: title }).closest('section')!).getByText(/^\d+$/)

describe('SummaryCards', () => {
  it('правильно показывает значения по статусам и просроченные', () => {
    render(<SummaryCards summary={summary()} />)
    expect(valueOf('Всего')).toHaveTextContent('10')
    expect(valueOf('К выполнению')).toHaveTextContent('3')
    expect(valueOf('В работе')).toHaveTextContent('2')
    expect(valueOf('Выполнено')).toHaveTextContent('5')
    expect(valueOf('Просрочено')).toHaveTextContent('1')
  })

  it('просроченные выделяются, только если их больше нуля', () => {
    const { rerender } = render(<SummaryCards summary={summary({ overdue: 2 })} />)
    expect(valueOf('Просрочено')).toHaveClass('summary-cards__value--danger')
    rerender(<SummaryCards summary={summary({ overdue: 0 })} />)
    expect(valueOf('Просрочено')).not.toHaveClass('summary-cards__value--danger')
  })
})
