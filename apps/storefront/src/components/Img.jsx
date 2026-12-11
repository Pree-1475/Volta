import { useEffect, useRef, useState } from 'react'

// Tiny blurred stand-in derived from the same Unsplash URL (w=24, low quality)
const tiny = (src) => (/images\.unsplash\.com/.test(src) ? src.replace(/([?&])w=\d+/, '$1w=24').replace(/([?&])q=\d+/, '$1q=30') : null)

// Lazy image with a blur-up placeholder. Render it inside a `relative` parent.
// className goes on the real image; the placeholder fills the parent behind it.
export default function Img({ src, alt = '', className = '', eager = false, smooth = true, ...rest }) {
  const [loaded, setLoaded] = useState(false)
  const ref = useRef()
  useEffect(() => {
    setLoaded(false)
    const el = ref.current
    if (el && el.complete && el.naturalWidth) setLoaded(true) // already cached
  }, [src])
  const ph = tiny(src)
  return (
    <>
      {ph && (
        <img
          src={ph} alt="" aria-hidden decoding="async"
          className={`pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-xl transition-opacity duration-700 ${loaded ? 'opacity-0' : 'opacity-100'}`}
        />
      )}
      <img
        ref={ref} src={src} alt={alt}
        loading={eager ? 'eager' : 'lazy'} decoding="async"
        onLoad={() => setLoaded(true)}
        className={className}
        style={{ opacity: loaded ? 1 : 0, transition: smooth ? 'opacity .7s ease, transform .7s cubic-bezier(0,0,.2,1)' : 'opacity .7s ease' }}
        {...rest}
      />
    </>
  )
}
