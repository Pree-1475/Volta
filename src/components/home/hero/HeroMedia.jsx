import { useEffect, useRef } from 'react'

/**
 * Panel media: a video (preferred) or a crossfading image sequence with a subtle Ken Burns scale.
 * `slide` is the active slide index (driven by Hero); `playing` pauses videos off-screen / when the tab is hidden.
 * Reduced motion: poster / first image only, no autoplay, no crossfade, no zoom.
 */
export default function HeroMedia({ media, objectPosition, alt, slide, playing, reducedMotion, priority }) {
  const videoRef = useRef(null)

  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    v.muted = true
    if (playing && !reducedMotion) v.play().catch(() => {})
    else v.pause()
  }, [playing, reducedMotion])

  const style = { objectPosition }

  if (media.type === 'video') {
    return (
      <video
        ref={videoRef}
        className="hero-media"
        style={style}
        muted loop playsInline
        autoPlay={!reducedMotion}
        preload="metadata"
        poster={media.poster}
        aria-label={media.alt || alt}
        width="800" height="1200"
      >
        {media.sources.map((s) => <source key={s.src} src={s.src} type={s.type} />)}
      </video>
    )
  }

  const hold = media.intervalMs ?? 5500
  const active = reducedMotion ? 0 : slide % media.images.length
  return (
    <>
      {media.images.map((img, i) => (
        <img
          key={img.src}
          className={`hero-media hero-media--slide${i === active ? ' is-active' : ''}`}
          style={{ ...style, '--kb-duration': `${hold + 1200}ms` }}
          src={img.src}
          srcSet={img.srcSet}
          sizes={img.sizes || '(min-width: 768px) 34vw, 82vw'}
          alt={i === 0 ? img.alt : ''}
          aria-hidden={i === 0 ? undefined : true}
          width="800" height="1200"
          loading={priority && i === 0 ? 'eager' : 'lazy'}
          {...(priority && i === 0 ? { fetchpriority: 'high' } : {})}
          decoding="async"
          draggable="false"
        />
      ))}
    </>
  )
}
