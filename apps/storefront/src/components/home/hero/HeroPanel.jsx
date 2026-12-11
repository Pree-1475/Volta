import { Link } from 'react-router-dom'
import HeroMedia from './HeroMedia.jsx'
import { ArrowLongIcon } from '../../ui/icons.jsx'

export default function HeroPanel({ panel, slide, playing, reducedMotion, priority }) {
  const { index, title, href, media, objectPosition } = panel
  return (
    <article className="hero-panel" aria-label={title}>
      <div className="hero-panel__media">
        <HeroMedia media={media} objectPosition={objectPosition} alt={title} slide={slide} playing={playing} reducedMotion={reducedMotion} priority={priority} />
      </div>
      <div className="hero-panel__scrim" aria-hidden="true" />
      <div className="hero-panel__content">
        <p className="hero-panel__index" aria-hidden="true">{index}<span className="hero-panel__dash" /></p>
        <h2 className="hero-panel__title">{title}</h2>
        <Link to={href} className="hero-panel__cta">
          <span className="hero-panel__cta-text">Shop Now<span className="sr-only"> {title}</span></span>
          <span className="hero-panel__arrow"><ArrowLongIcon /></span>
        </Link>
      </div>
    </article>
  )
}
