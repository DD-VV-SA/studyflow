// Даты: сервер хранит UTC, показываем в часовом поясе браузера
const formatter = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatDate(iso: string | null): string {
  return iso ? formatter.format(new Date(iso)) : '—'
}

/** Значение для <input type="datetime-local"> из ISO-строки (в поясе браузера). */
export function toLocalInput(iso: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  const shifted = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return shifted.toISOString().slice(0, 16)
}

/** ISO-строка в UTC из значения <input type="datetime-local">; пусто — null. */
export function fromLocalInput(value: string): string | null {
  return value ? new Date(value).toISOString() : null
}
