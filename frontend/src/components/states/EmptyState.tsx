import { Button } from '../ui/Button'

export interface EmptyStateProps {
  title: string
  actionLabel?: string
  onAction?: () => void
}

export function EmptyState({ title, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="state">
      <p>{title}</p>
      {actionLabel && onAction && (
        <Button variant="primary" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  )
}
