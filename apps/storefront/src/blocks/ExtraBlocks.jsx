import { useState } from 'react'
import { Link } from 'react-router-dom'

export function ImageBannerBlock({ props }) {
  const img = props?.image
  return (
    <section className="cms-banner">
      {img?.src && <img src={img.src} srcSet={img.srcSet} alt={img.alt || props?.heading || ''} className="cms-banner__img" />}
      <div className="cms-banner__overlay">
        {props?.eyebrow && <p className="cms-eyebrow">{props.eyebrow}</p>}
        {props?.heading && <h2 className="cms-banner__title">{props.heading}</h2>}
        {props?.ctaLabel && props?.ctaHref && (
          <Link to={props.ctaHref} className="cms-btn">{props.ctaLabel}</Link>
        )}
      </div>
    </section>
  )
}

export function ImageTextSplitBlock({ props }) {
  const img = props?.image
  const reverse = props?.imagePosition === 'right'
  return (
    <section className="cms-section">
      <div className={`cms-container cms-split ${reverse ? 'is-reverse' : ''}`}>
        <div className="cms-split__media">
          {img?.src && <img src={img.src} srcSet={img.srcSet} alt={img.alt || props?.heading || ''} />}
        </div>
        <div className="cms-split__content">
          {props?.eyebrow && <p className="cms-eyebrow">{props.eyebrow}</p>}
          {props?.heading && <h2 className="cms-heading">{props.heading}</h2>}
          {props?.body && <p className="cms-body">{props.body}</p>}
          {props?.ctaLabel && props?.ctaHref && (
            <Link to={props.ctaHref} className="cms-btn">{props.ctaLabel}</Link>
          )}
        </div>
      </div>
    </section>
  )
}

export function FaqBlock({ props }) {
  const [openIdx, setOpenIdx] = useState(null)
  const items = props?.items || []
  if (!items.length) return null
  return (
    <section className="cms-section">
      <div className="cms-container cms-faq">
        {props?.heading && <h2 className="cms-heading">{props.heading}</h2>}
        <div className="cms-faq__list">
          {items.map((item, i) => {
            const open = openIdx === i
            return (
              <div key={i} className="cms-faq__item">
                <button
                  type="button"
                  className="cms-faq__q"
                  aria-expanded={open}
                  onClick={() => setOpenIdx(open ? null : i)}
                >
                  <span>{item.question}</span>
                  <span>{open ? '−' : '+'}</span>
                </button>
                {open && <div className="cms-faq__a">{item.answer}</div>}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export function ReviewsBlock({ props, data }) {
  const items = data?.reviews || []
  if (!items.length) return null
  return (
    <section className="cms-section">
      <div className="cms-container">
        {props?.heading && <h2 className="cms-heading">{props.heading}</h2>}
        <div className="cms-reviews">
          {items.map((r) => (
            <blockquote key={r.id} className="cms-review-card">
              <p className="cms-review-card__body">“{r.body}”</p>
              <footer className="cms-review-card__author">
                {r.author}{r.city ? `, ${r.city}` : ''} · {'★'.repeat(r.rating)}
              </footer>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  )
}

export function SpacerBlock({ props }) {
  const heights = { sm: 24, md: 48, lg: 80 }
  const h = heights[props?.size] ?? 48
  return <div style={{ height: h }} aria-hidden="true" />
}
