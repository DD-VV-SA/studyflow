// Пагинация по X-Total-Count (FR-007)
interface PaginationProps {
  total: number
  limit: number
  offset: number
  onChange: (offset: number) => void
}

export function Pagination({ total, limit, offset, onChange }: PaginationProps) {
  if (total === 0) return null
  const from = offset + 1
  const to = Math.min(offset + limit, total)
  const page = Math.floor(offset / limit) + 1
  const pages = Math.ceil(total / limit)
  return (
    <nav className="pagination" aria-label="Страницы">
      <span>
        Показано {from}–{to} из {total}
      </span>
      <button type="button" disabled={offset === 0} onClick={() => onChange(Math.max(0, offset - limit))}>
        ← Назад
      </button>
      <span>
        {page} / {pages}
      </span>
      <button type="button" disabled={to >= total} onClick={() => onChange(offset + limit)}>
        Вперёд →
      </button>
    </nav>
  )
}
