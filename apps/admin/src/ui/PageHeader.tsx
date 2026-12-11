import type { ReactNode } from 'react'

interface Props {
  title: string
  lede?: string
  /** Edit screens: a link back to the list, and the bar stays pinned while the form scrolls. */
  back?: { label: string; onClick: () => void }
  children?: ReactNode
}

/** Title, a one-line explanation of what the screen controls, and the screen's main buttons. */
export function PageHeader({ title, lede, back, children }: Props) {
  return (
    <div className={`adm-head${back ? ' adm-head--bar' : ''}`}>
      <div>
        {back && <button type="button" className="adm-back" onClick={back.onClick}>← {back.label}</button>}
        <h1>{title}</h1>
        {lede && <p className="adm-lede">{lede}</p>}
      </div>
      {children && <div className="adm-actions">{children}</div>}
    </div>
  )
}
