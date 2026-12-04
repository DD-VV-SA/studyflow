import { Spinner } from '../ui/Spinner'

export function LoadingState({ text = 'Загрузка…' }: { text?: string }) {
  return (
    <div className="state" role="status" aria-live="polite">
      <Spinner />
      <p>{text}</p>
    </div>
  )
}
