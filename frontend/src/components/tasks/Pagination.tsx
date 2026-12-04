// Серверная пагинация по X-Total-Count (FR-007)
import { Button } from '../ui/Button'

export interface PaginationProps {
  total: number
  limit: number
  offset: number
  onChange: (offset: number) => void
}

export function Pagination({ total, limit, offset, onChange }: PaginationProps) {
  if (total === 0) return null
  const to = Math.min(offset + limit, total)
  const page = Math.floor(offset / limit) + 1
  const pages = Math.ceil(total / limit)
  return (
    <nav className="pagination" aria-label="Страницы списка задач">
      <span>
        Показано {offset + 1}–{to} из {total}
      </span>
      <Button size="sm" disabled={offset === 0} onClick={() => onChange(Math.max(0, offset - limit))}>
        ← Назад
      </Button>
      <span>
        {page} / {pages}
      </span>
      <Button size="sm" disabled={to >= total} onClick={() => onChange(offset + limit)}>
        Вперёд →
      </Button>
    </nav>
  )
}
