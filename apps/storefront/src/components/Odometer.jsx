// Digits roll vertically like an odometer when `value` changes.
export default function Odometer({ value, digits = 2, className = '' }) {
  const s = String(value).padStart(digits, '0')
  return (
    <span className={`inline-flex ${className}`} aria-label={s}>
      {s.split('').map((ch, i) => (
        <span key={i} aria-hidden className="relative inline-block h-[1em] overflow-hidden leading-none">
          <span
            className="block transition-transform duration-[900ms] ease-[cubic-bezier(.16,1,.3,1)] will-change-transform"
            style={{ transform: `translateY(-${Number(ch)}em)` }}
          >
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
              <span key={n} className="block h-[1em] leading-none">{n}</span>
            ))}
          </span>
        </span>
      ))}
    </span>
  )
}
