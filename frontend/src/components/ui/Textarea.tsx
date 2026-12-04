import { useId } from 'react'
import { describedBy, Field } from './Field'

export interface TextareaProps {
  label: string
  value: string
  onChange: (value: string) => void
  hint?: string
  error?: string
  rows?: number
  disabled?: boolean
  className?: string
}

export function Textarea({ label, value, onChange, hint, error, rows = 3, disabled, className }: TextareaProps) {
  const id = useId()
  return (
    <Field id={id} label={label} hint={hint} error={error} className={className}>
      <textarea
        id={id}
        className="control"
        value={value}
        rows={rows}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
      />
    </Field>
  )
}
