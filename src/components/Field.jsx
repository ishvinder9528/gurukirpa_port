import { useId } from 'react'

// A labelled text box, text area or select with its error message.
export default function Field({ as: Tag = 'input', label, hint, error, children, ...rest }) {
  const id = useId()
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ')
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {hint && <span id={`${id}-hint`} className="hint">{hint}</span>}
      <Tag id={id} aria-invalid={error ? true : undefined} aria-describedby={described || undefined} {...rest}>
        {children}
      </Tag>
      {error && <span id={`${id}-error`} className="field__error">{error}</span>}
    </div>
  )
}
