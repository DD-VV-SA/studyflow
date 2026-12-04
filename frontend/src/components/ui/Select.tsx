import { useId, type Ref } from 'react'
import { describedBy, Field } from './Field'

export interface SelectOption {
  value: string
  label: string
}

export interface SelectProps {
  label: string
  value: string
  options: SelectOption[]
  onChange: (value: string) => void
  /** Пустой вариант в начале списка, например «Все дисциплины». */
  placeholder?: string
  hint?: string
  error?: string
  required?: boolean
  disabled?: boolean
  selectRef?: Ref<HTMLSelectElement>
  className?: string
}

export function Select({ label, value, options, onChange, placeholder, hint, error, required, disabled, selectRef, className }: SelectProps) {
  const id = useId()
  return (
    <Field id={id} label={label} required={required} hint={hint} error={error} className={className}>
      <select
        id={id}
        ref={selectRef}
        className="control"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  )
}
