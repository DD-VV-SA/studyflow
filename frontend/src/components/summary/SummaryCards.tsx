// Карточки-счётчики сводки (FR-014)
import type { Summary } from '../../api/types'
import { cx } from '../../utils/cx'
import { STATUS_LABELS } from '../../utils/status'
import { Card } from '../ui/Card'

export function SummaryCards({ summary }: { summary: Summary }) {
  const cards = [
    { title: 'Всего', value: summary.total },
    { title: STATUS_LABELS.todo, value: summary.by_status.todo },
    { title: STATUS_LABELS.in_progress, value: summary.by_status.in_progress },
    { title: STATUS_LABELS.done, value: summary.by_status.done },
    { title: 'Просрочено', value: summary.overdue, danger: summary.overdue > 0 },
  ]
  return (
    <div className="summary-cards">
      {cards.map((card) => (
        <Card key={card.title} title={card.title}>
          <p className={cx('summary-cards__value', card.danger && 'summary-cards__value--danger')}>{card.value}</p>
        </Card>
      ))}
    </div>
  )
}
