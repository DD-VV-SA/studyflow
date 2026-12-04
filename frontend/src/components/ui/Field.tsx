// Общая обвязка поля: подпись, звёздочка обязательности, подсказка и ошибка со связью через aria
import type { ReactNode } from 'react'
import { cx } from '../../utils/cx'

export interface FieldProps {
  id: string
  label: string
  required?: boolean
  hint?: string
  error?: string
  className?: string
  children: ReactNode
}

export const hintId = (id: string) => `${id}-hint`
export const errorId = (id: string) => `${id}-error`

/** Значение aria-describedby: подсказка и ошибка, если они есть. */
export function describedBy(id: string, hint?: string, error?: string): string | undefined {
  return [hint && hintId(id), error && errorId(id)].filter(Boolean).join(' ') || undefined
}

export function Field({ id, label, required, hint, error, className, children }: FieldProps) {
  return (
    <div className={cx('field', error && 'field--invalid', className)}>
      <label htmlFor={id} className="field__label">
        {label}
        {required && (
          <span className="field__required" aria-hidden="true">
            {' '}*
          </span>
        )}
      </label>
      {children}
      {hint && (
        <p id={hintId(id)} className="field__hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId(id)} className="field__error">
          {error}
        </p>
      )}
    </div>
  )
}
