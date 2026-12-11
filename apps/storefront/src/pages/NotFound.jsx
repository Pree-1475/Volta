import { Link } from 'react-router-dom'
import { useLabel } from '../api/SiteContext.jsx'

export function NotFound() {
  const title = useLabel('notFoundTitle')
  const text = useLabel('notFoundText')
  const button = useLabel('notFoundButton')
  return (
    <section className="cms-section" style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
      <div className="cms-container">
        <p className="cms-eyebrow">404</p>
        <h1 className="cms-heading">{title}</h1>
        <p>{text}</p>
        <Link to="/" className="cms-btn">{button}</Link>
      </div>
    </section>
  )
}
