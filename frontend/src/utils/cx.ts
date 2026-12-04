/** Склеивает имена CSS-классов, пропуская пустые. */
export function cx(...names: Array<string | false | null | undefined>): string {
  return names.filter(Boolean).join(' ')
}
