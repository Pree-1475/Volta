import { useState } from 'react'
import { Link } from 'react-router-dom'
import { RichText } from './RichText.jsx'

const Image = ({ image, className, sizes }) =>
  image ? <img src={image.src} srcSet={image.srcSet} sizes={sizes} width={image.width} height={image.height} alt={image.alt} className={className} loading="lazy" decoding="async" /> : null

const Cta = ({ label, link }) => (label && link ? <Link to={link} className="cms-btn">{label}</Link> : null)

export function RichTextBlock({ props }) {
  return (
    <section className={`cms-section cms-align-${props.align || 'left'}`}>
      <div className="cms-container cms-container--narrow">
        {props.heading && <h2 className="cms-heading">{props.heading}</h2>}
        <RichText source={props.content} />
      </div>
    </section>
  )
}

export function ImageBannerBlock({ props }) {
  return (
    <section className={`cms-banner cms-banner--${props.height || 'md'} cms-align-${props.align || 'center'}`}>
      <Image image={props.image} className="cms-banner__img" sizes="100vw" />
      <div className="cms-banner__overlay">
        {props.heading && <h2 className="cms-banner__title">{props.heading}</h2>}
        {props.text && <p className="cms-banner__text">{props.text}</p>}
        <Cta label={props.ctaLabel} link={props.link} />
      </div>
    </section>
  )
}

export function ImageTextSplitBlock({ props }) {
  return (
    <section className="cms-section">
      <div className={`cms-container cms-split${props.imagePosition === 'right' ? ' is-reverse' : ''}`}>
        <div className="cms-split__media"><Image image={props.image} sizes="(min-width: 768px) 50vw, 100vw" /></div>
        <div className="cms-split__content">
          {props.heading && <h2 className="cms-heading">{props.heading}</h2>}
          <RichText source={props.content} />
          <Cta label={props.ctaLabel} link={props.link} />
        </div>
      </div>
    </section>
  )
}

export function FaqBlock({ props }) {
  const [open, setOpen] = useState(null)
  const items = props.items || []
  if (!items.length) return null
  return (
    <section className="cms-section">
      <div className="cms-container cms-container--narrow">
        {props.heading && <h2 className="cms-heading">{props.heading}</h2>}
        <div className="cms-faq__list">
          {items.map((item, i) => (
            <div key={i} className="cms-faq__item">
              <h3>
                <button type="button" className="cms-faq__q" aria-expanded={open === i} aria-controls={`faq-${i}`} onClick={() => setOpen(open === i ? null : i)}>
                  <span>{item.question}</span><span aria-hidden="true">{open === i ? '−' : '+'}</span>
                </button>
              </h3>
              <div id={`faq-${i}`} role="region" hidden={open !== i} className="cms-faq__a"><RichText source={item.answer} /></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function ReviewsBlock({ props, data }) {
  const items = data?.reviews || []
  if (!items.length) return null // no real reviews yet: show nothing rather than placeholders
  return (
    <section className="cms-section">
      <div className="cms-container">
        {props.heading && <h2 className="cms-heading">{props.heading}</h2>}
        <div className="cms-reviews">
          {items.map((r) => (
            <blockquote key={r.id} className="cms-review-card">
              <p className="cms-review-card__body">“{r.body}”</p>
              <footer className="cms-review-card__author">{r.author}{r.city ? `, ${r.city}` : ''} · <span aria-label={`${r.rating} out of 5`}>{'★'.repeat(r.rating)}</span></footer>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  )
}

const SPACE = { sm: 24, md: 48, lg: 80 }
export const SpacerBlock = ({ props }) => <div style={{ height: SPACE[props.size] ?? SPACE.md }} aria-hidden="true" />
