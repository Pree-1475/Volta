import { Link } from 'react-router-dom'

export function NotFound() {
  return (
    <section className="cms-section" style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
      <div className="cms-container">
        <p className="cms-eyebrow">404</p>
        <h1 className="cms-heading">Page not found</h1>
        <p className="cms-body">The page you are looking for does not exist or has been moved.</p>
        <Link to="/" className="cms-btn">Return Home</Link>
      </div>
    </section>
  )
}
