import { cx } from '../../utils/cx'

export interface SpinnerProps {
  size?: 'sm' | 'md'
  /** Если задан — спиннер озвучивается скринридером, иначе он декоративный. */
  label?: string
  className?: string
}

export function Spinner({ size = 'md', label, className }: SpinnerProps) {
  return (
    <span
      className={cx('spinner', `spinner--${size}`, className)}
      role={label ? 'status' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  )
}
