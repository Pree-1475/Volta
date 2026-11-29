import { Link } from 'react-router-dom'

export default function CategoryCard({ category }) {
  const { label, href, image } = category
  return (
    <li className="cat-card-item">
      <Link to={href} className="cat-card">
        <span className="cat-card__media">
          <img src={image.src} alt={image.alt} width="600" height="800" loading="lazy" decoding="async" draggable="false" />
        </span>
        <span className="cat-card__label">{label}</span>
      </Link>
    </li>
  )
}
