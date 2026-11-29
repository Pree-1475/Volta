/** Non-interactive scroll indicator: fill width = visible fraction, offset follows progress (transform only). */
export default function ScrollProgress({ progress, visibleFraction }) {
  return (
    <div className="idols-progress" aria-hidden="true">
      <span className="idols-progress__fill" style={{ transform: `translateX(${progress * (1 - visibleFraction) * 100}%) scaleX(${visibleFraction})` }} />
    </div>
  )
}
