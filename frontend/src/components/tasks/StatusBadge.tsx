// Статус задачи и признак просрочки (FR-013) — перевод предметных понятий в тон бейджа
import type { Task } from '../../api/types'
import { STATUS_LABELS } from '../../utils/status'
import { Badge, type BadgeTone } from '../ui/Badge'

const TONES: Record<Task['status'], BadgeTone> = { todo: 'neutral', in_progress: 'warning', done: 'success' }

export function StatusBadge({ task }: { task: Pick<Task, 'status' | 'is_overdue'> }) {
  return (
    <span className="badges">
      <Badge tone={TONES[task.status]}>{STATUS_LABELS[task.status]}</Badge>
      {task.is_overdue && <Badge tone="danger">Просрочена</Badge>}
    </span>
  )
}
