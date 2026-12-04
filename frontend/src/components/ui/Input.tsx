import { useId, type Ref } from 'react'
import { describedBy, Field } from './Field'

export interface InputProps {
  label: string
  value: string
  onChange: (value: string) => void
  type?: 'text' | 'datetime-local'
  hint?: string
  error?: string
  required?: boolean
  disabled?: boolean
  maxLength?: number
  inputRef?: Ref<HTMLInputElement>
  className?: string
}

export function Input({ label, value, onChange, type = 'text', hint, error, required, disabled, maxLength, inputRef, className }: InputProps) {
  const id = useId()
  return (
    <Field id={id} label={label} required={required} hint={hint} error={error} className={className}>
      <input
        id={id}
        ref={inputRef}
        className="control"
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        disabled={disabled}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
      />
    </Field>
  )
}
