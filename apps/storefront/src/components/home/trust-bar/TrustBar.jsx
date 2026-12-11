import { brandName } from '../../../lib/brand.js'
import './TrustBar.css'

const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round', strokeLinejoin: 'round' }
export const TRUST_ICONS = {
  truck: <><path d="M3 7h11v9H3z" /><path d="M14 10h4l3 3v3h-7z" /><circle cx="7.5" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" /></>,
  return: <><path d="M4 12a8 8 0 1 0 2.5-5.8" /><path d="M4 4v4h4" /><path d="M12 8v4l2.5 1.5" /></>,
  shield: <><path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z" /><path d="m9 12 2.2 2.2L15.5 10" /></>,
  hallmark: <><circle cx="12" cy="10" r="6" /><path d="M9 15.5 8 21l4-2 4 2-1-5.5" /><path d="m9.5 10 1.8 1.8 3.2-3.2" /></>,
}

/** Row of reassurance cards. Items come from data/home/trust-bar.js. */
export default function TrustBar({ items }) {
  return (
    <section className="trust" aria-label={`Why shop with ${brandName()}`}>
      <ul className="trust__list" role="list">
        {items.map((it) => (
          <li key={it.id} className="trust__item">
            <svg className="trust__icon" width="34" height="34" viewBox="0 0 24 24" aria-hidden="true" focusable="false" {...P}>{TRUST_ICONS[it.icon]}</svg>
            <div>
              <p className="trust__title">{it.title}</p>
              <p className="trust__text">{it.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
