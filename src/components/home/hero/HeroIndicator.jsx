export default function HeroIndicator({ count, active, onSelect }) {
  return (
    <div className="hero-indicator" role="group" aria-label="Hero position">
      {Array.from({ length: count }, (_, i) => (
        <button key={i} type="button" className={`hero-indicator__dash${i === active ? ' is-active' : ''}`} aria-label={`Show panel ${i + 1}`} aria-current={i === active || undefined} onClick={() => onSelect(i)} />
      ))}
    </div>
  )
}
