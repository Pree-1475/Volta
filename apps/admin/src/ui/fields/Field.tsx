import { useId, type ReactNode } from 'react'

/** Label + control + hint. The label is tied to the control so screen readers and tests can find it. */
export function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string) => ReactNode }) {
  const id = useId()
  return (
    <div className="adm-field">
      <label htmlFor={id}>{label}</label>
      {children(id)}
      {hint && <span className="adm-help">{hint}</span>}
    </div>
  )
}
