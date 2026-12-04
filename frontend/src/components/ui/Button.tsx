import type { MouseEventHandler, ReactNode } from 'react'
import { cx } from '../../utils/cx'
import { Spinner } from './Spinner'

export interface ButtonProps {
  children: ReactNode
  onClick?: MouseEventHandler<HTMLButtonElement>
  type?: 'button' | 'submit'
  variant?: 'primary' | 'secondary' | 'danger'
  size?: 'sm' | 'md'
  disabled?: boolean
  /** Действие выполняется: кнопка недоступна, показывает спиннер и aria-busy. */
  loading?: boolean
  /** Нужен, если на кнопке нет понятного текста. */
  'aria-label'?: string
  className?: string
}

export function Button({
  children,
  onClick,
  type = 'button',
  variant = 'secondary',
  size = 'md',
  disabled = false,
  loading = false,
  className,
  ...aria
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx('btn', `btn--${variant}`, `btn--${size}`, className)}
      onClick={onClick}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...aria}
    >
      {loading && <Spinner size="sm" />}
      {children}
    </button>
  )
}
