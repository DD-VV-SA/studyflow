import type { ReactNode } from 'react'
import { cx } from '../../utils/cx'

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger'

export interface BadgeProps {
  tone?: BadgeTone
  children: ReactNode
  className?: string
}

export function Badge({ tone = 'neutral', children, className }: BadgeProps) {
  return <span className={cx('badge', `badge--${tone}`, className)}>{children}</span>
}
