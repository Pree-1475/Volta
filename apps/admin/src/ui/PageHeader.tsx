import type { ReactNode } from 'react'

/** Title, a one-line explanation of what the screen controls, and the screen's main buttons. */
export function PageHeader({ title, lede, children }: { title: string; lede?: string; children?: ReactNode }) {
  return (
    <div className="adm-head">
      <div>
        <h1>{title}</h1>
        {lede && <p className="adm-lede">{lede}</p>}
      </div>
      {children && <div className="adm-actions">{children}</div>}
    </div>
  )
}
