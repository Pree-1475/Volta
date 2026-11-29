import { Link } from 'react-router-dom'

export default function SectionHeader({ id, title, linkLabel, linkHref }) {
  return (
    <div className="section-header">
      <h2 id={id} className="section-header__title">{title}</h2>
      <Link to={linkHref} className="section-header__link">{linkLabel}</Link>
    </div>
  )
}
