import { useState } from 'react'
import { apiFetch } from '../../api/client.js'
import { useLabel } from '../../api/SiteContext.jsx'

const fmtDate = (iso) => new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(iso))

/** Delivery estimate for a pincode, worked out by the API from the delivery settings in the CMS. */
export default function PincodeChecker() {
  const heading = useLabel('deliveryHeading')
  const placeholder = useLabel('pincodePlaceholder')
  const notDeliverable = useLabel('notDeliverable')
  const [pin, setPin] = useState('')
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)

  const check = async (e) => {
    e.preventDefault()
    if (!/^[1-9]\d{5}$/.test(pin)) return setResult({ invalid: true })
    setBusy(true)
    try {
      setResult(await apiFetch('/pincode-check', { method: 'POST', body: JSON.stringify({ pincode: pin }) }))
    } catch {
      setResult({ failed: true })
    } finally {
      setBusy(false)
    }
  }

  let message = null
  if (result?.invalid) message = 'Please enter a valid 6-digit pincode.'
  else if (result?.failed) message = 'We could not check this pincode right now. Please try again.'
  else if (result && !result.serviceable) message = notDeliverable

  return (
    <div className="mt-7">
      <p className="text-[11px] tracking-[0.25em] uppercase text-ink/55 mb-3">{heading}</p>
      <form onSubmit={check} className="flex gap-2" noValidate>
        <input
          value={pin} onChange={(e) => { setPin(e.target.value.replace(/\D/g, '').slice(0, 6)); setResult(null) }}
          inputMode="numeric" autoComplete="postal-code" placeholder={placeholder} aria-label="Delivery pincode"
          className="min-w-0 flex-1 rounded-full border border-ink/25 bg-transparent px-5 py-3 text-sm outline-none transition-colors placeholder:text-ink/40 focus:border-ink focus-visible:ring-2 focus-visible:ring-gold"
        />
        <button type="submit" disabled={busy} className="shrink-0 rounded-full border border-ink px-6 py-3 text-sm tracking-wide transition-colors hover:bg-ink hover:text-ivory disabled:opacity-50">Check</button>
      </form>
      <div aria-live="polite" className="min-h-[1.75rem]">
        {result?.serviceable && (
          <p className="mt-3 flex items-center gap-2 text-sm text-ink">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#B8925A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            Delivery by <span className="font-medium">{fmtDate(result.estimatedDate)}</span>
          </p>
        )}
        {message && <p className="mt-3 text-sm text-ink">{message}</p>}
      </div>
    </div>
  )
}
