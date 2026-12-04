// Состояние «загрузка»
export function LoadingState({ text = 'Загрузка…' }: { text?: string }) {
  return (
    <div className="state" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      {text}
    </div>
  )
}
