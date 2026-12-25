import { Link } from 'react-router-dom'
import { useSite } from '../api/SiteContext.jsx'
import { TRUST_ICONS } from './home/trust-bar/TrustBar.jsx'

const SOCIAL_ICONS = {
  instagram: <><rect x="4" y="4" width="16" height="16" rx="5" /><circle cx="12" cy="12" r="3.6" /><circle cx="16.8" cy="7.2" r="0.6" fill="currentColor" /></>,
  facebook: <path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8.500A.5.5 0 0 1 14 8Z" />,
  pinterest: <path d="M9 20l2-8m-1-3a3 3 0 1 1 4 3c-1 .5-2 .2-2-1M12 3a8 8 0 0 0-3 15.400" />,
  youtube: <><rect x="3" y="6" width="18" height="12" rx="4" /><path d="m10 9.500 5 2.500-5 2.500Z" /></>,
}

/** Site footer. Text, link columns, social links and trust items all come from the CMS (Site → Footer / Trust items). */
export default function Footer() {
  const { site } = useSite()
  const footer = site?.footer
  if (!footer) return null
  const wordmark = site.header?.wordmark || site.settings?.brand?.name
  const trust = site.trust?.items || []
  const social = (footer.social || []).filter((s) => s.url)
  const { phone, whatsapp, email, address } = site.settings?.contact || {}
  const digits = (v) => v.replace(/[^\d+]/g, '')

  return (
    <footer className="relative overflow-hidden bg-cream text-ink border-t border-ink/10 pt-20 md:pt-28">
      <div
        className="mx-auto max-w-[1380px] px-5 md:px-10 grid grid-cols-2 gap-x-6 gap-y-10 md:gap-12 md:[grid-template-columns:1.4fr_repeat(var(--cols),1fr)]"
        style={{ '--cols': Math.max(footer.columns.length, 1) }}
      >
        <div className="col-span-2 md:col-span-1">
          <p className="font-display text-3xl tracking-[0.2em]">{wordmark}</p>
          {footer.blurb && <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink/60">{footer.blurb}</p>}
          <ul className="mt-5 grid gap-1.5 text-sm text-ink/70">
            {phone && <li><a href={`tel:${digits(phone)}`} className="hover:text-ink transition-colors">{phone}</a></li>}
            {whatsapp && <li><a href={`https://wa.me/${digits(whatsapp).replace('+', '')}`} target="_blank" rel="noopener noreferrer" className="hover:text-ink transition-colors">WhatsApp</a></li>}
            {email && <li><a href={`mailto:${email}`} className="hover:text-ink transition-colors">{email}</a></li>}
            {address && <li className="max-w-xs">{address}</li>}
            <li><Link to="/track-order" className="hover:text-ink transition-colors">Track Order</Link></li>
          </ul>
          {social.length > 0 && (
            <div className="mt-6 flex gap-3">
              {social.map((s) => (
                <a key={s.network} href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.network[0].toUpperCase() + s.network.slice(1)} className="grid place-items-center w-10 h-10 rounded-full border border-ink/25 hover:bg-gold hover:border-gold hover:text-ivory transition-colors">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{SOCIAL_ICONS[s.network]}</svg>
                </a>
              ))}
            </div>
          )}
        </div>
        {footer.columns.map((col) => (
          <div key={col.heading} className={col.links.length > 5 ? 'col-span-2 md:col-span-1' : ''}>
            <p className="text-[11px] tracking-[0.3em] uppercase text-gold mb-5">{col.heading}</p>
            {/* A long list reads better as two short columns than one tall one. */}
            <ul className={`grid gap-3 ${col.links.length > 5 ? 'grid-cols-2 gap-x-6 md:grid-flow-col md:grid-rows-[repeat(var(--rows),auto)]' : ''}`} style={{ '--rows': Math.ceil(col.links.length / 2) }}>
              {col.links.map((l) => (
                <li key={l.label}><Link to={l.link} className="text-sm text-ink/70 hover:text-ink transition-colors">{l.label}</Link></li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <p aria-hidden className="brand-fill mt-16 md:mt-24 text-center font-display leading-[0.8] select-none text-[24vw] tracking-[0.02em] text-transparent" style={{ WebkitTextStroke: '1.5px rgba(184,146,90,0.7)' }}>
        {wordmark}
      </p>

      {trust.length > 0 && (
        <div className="relative mx-auto max-w-[1380px] px-5 md:px-10 border-t border-ink/10">
          <ul className="grid grid-cols-2 gap-x-6 gap-y-6 py-8 md:grid-cols-4">
            {trust.map((t) => (
              <li key={t.title} className="flex items-center gap-3.5 text-ink/80">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-gold/50 text-gold">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{TRUST_ICONS[t.icon]}</svg>
                </span>
                <span className="text-[13px] tracking-wide">{t.title}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="relative mx-auto max-w-[1380px] px-5 md:px-10 py-6 flex flex-col md:flex-row justify-between gap-2 text-xs text-ink/45 border-t border-ink/10">
        <p>{footer.copyright}</p>
        <p>{footer.tagline}</p>
      </div>
    </footer>
  )
}
