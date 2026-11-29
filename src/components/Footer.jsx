const cols = [
  { h: 'Shop', l: ['Rings', 'Bracelets', 'Necklaces', 'Silver Idols'] },
  { h: 'Company', l: ['Our Story', 'Craftsmanship', 'Journal', 'Careers'] },
  { h: 'Help', l: ['Shipping', 'Returns', 'Care Guide', 'Contact'] },
]
const trust = [
  ['Free Shipping', <><path d="M3 7h11v9H3z" /><path d="M14 10h4l3 3v3h-7" /><circle cx="7.5" cy="17.5" r="1.8" /><circle cx="17.5" cy="17.5" r="1.8" /></>],
  ['30-Day Returns', <><path d="M4 12a8 8 0 0 1 14-5.3L20 9" /><path d="M20 4v5h-5" /><path d="M20 12a8 8 0 0 1-14 5.3L4 15" /><path d="M4 20v-5h5" /></>],
  ['Secure Payments', <><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>],
  ['BIS Hallmarked Silver', <><path d="M12 3 4 6v6c0 4.5 3.2 7.800 8 9 4.800-1.200 8-4.500 8-9V6Z" /><path d="m9 12 2.200 2.200L15.500 10" /></>],
]
const social = [
  ['Instagram', <><rect x="4" y="4" width="16" height="16" rx="5" /><circle cx="12" cy="12" r="3.6" /><circle cx="16.8" cy="7.2" r="0.6" fill="currentColor" /></>],
  ['Facebook', <path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8.500A.5.5 0 0 1 14 8Z" />],
  ['Pinterest', <path d="M9 20l2-8m-1-3a3 3 0 1 1 4 3c-1 .5-2 .2-2-1M12 3a8 8 0 0 0-3 15.400" />],
  ['YouTube', <><rect x="3" y="6" width="18" height="12" rx="4" /><path d="m10 9.500 5 2.500-5 2.500Z" /></>],
]

export default function Footer() {
  return (
    <footer className="relative overflow-hidden bg-cream text-ink border-t border-ink/10 pt-20 md:pt-28">
      <div className="mx-auto max-w-[1380px] px-5 md:px-10 grid grid-cols-2 gap-x-6 gap-y-10 md:gap-12 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="col-span-2 md:col-span-1">
          <p className="font-display text-3xl tracking-[0.2em]">VOLTA</p>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink/60">
            Gold plated jewelry for every day and pure silver idols for every prayer, handcrafted in India.
          </p>
          <div className="mt-6 flex gap-3">
            {social.map(([n, d]) => (
              <a key={n} href="#" aria-label={n} className="grid place-items-center w-10 h-10 rounded-full border border-ink/25 hover:bg-gold hover:border-gold hover:text-ivory transition-colors">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{d}</svg>
              </a>
            ))}
          </div>
        </div>
        {cols.map((c) => (
          <div key={c.h}>
            <p className="text-[11px] tracking-[0.3em] uppercase text-gold mb-5">{c.h}</p>
            <ul className="grid gap-3">
              {c.l.map((x) => (
                <li key={x}><a href="#" className="text-sm text-ink/70 hover:text-ink transition-colors">{x}</a></li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <p
        aria-hidden
        className="brand-fill mt-16 md:mt-24 text-center font-display leading-[0.8] select-none text-[24vw] tracking-[0.02em] text-transparent"
        style={{ WebkitTextStroke: '1.5px rgba(184,146,90,0.7)' }}
      >
        VOLTA
      </p>

      <div className="relative mx-auto max-w-[1380px] px-5 md:px-10 border-t border-ink/10">
        <ul className="grid grid-cols-2 gap-x-6 gap-y-6 py-8 md:grid-cols-4">
          {trust.map(([label, icon]) => (
            <li key={label} className="flex items-center gap-3.5 text-ink/80">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-gold/50 text-gold">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{icon}</svg>
              </span>
              <span className="text-[13px] tracking-wide">{label}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative mx-auto max-w-[1380px] px-5 md:px-10 py-6 flex flex-col md:flex-row justify-between gap-2 text-xs text-ink/45 border-t border-ink/10">
        <p>© 2026 Volta. All rights reserved.</p>
        <p>Made with care in India</p>
      </div>
    </footer>
  )
}
