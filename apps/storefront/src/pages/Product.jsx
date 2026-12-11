import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { apiFetch, useApi, useProduct } from '../api/client.js'
import { buildWhatsAppUrl, useSite } from '../api/SiteContext.jsx'
import ProductCard from '../components/ProductCard.jsx'

const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')

function fillTokens(text, p, variant) {
  return String(text || '')
    .replaceAll('{name}', p?.name || '')
    .replaceAll('{purity}', p?.purity ? String(p.purity) : '')
    .replaceAll('{weight}', variant?.weightG ? String(variant.weightG) : '')
    .replaceAll('{height}', variant?.heightIn ? String(variant.heightIn) : '')
}

export default function Product() {
  const { slug } = useParams()
  const { site } = useSite()
  const { data: product, loading, error } = useProduct(slug)
  const { data: related } = useApi(slug ? `related:${slug}` : null, () => apiFetch(`/products/${encodeURIComponent(slug)}/related`))

  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0)
  const [selectedOptions, setSelectedOptions] = useState({})
  const [activeImgIdx, setActiveImgIdx] = useState(0)
  const [openAcc, setOpenAcc] = useState('description')
  const [pincode, setPincode] = useState('')
  const [pinResult, setPinResult] = useState(null)
  const [pinError, setPinError] = useState('')

  useEffect(() => {
    setSelectedVariantIdx(0)
    setActiveImgIdx(0)
    setSelectedOptions({})
  }, [slug])

  useEffect(() => {
    if (product?.seo?.title) document.title = product.seo.title
    else if (product?.name) document.title = `${product.name} — Volta`
  }, [product])

  if (loading) return <main id="main" className="min-h-[60vh] p-12 text-center">Loading piece...</main>
  if (error || !product) {
    return (
      <main id="main" className="min-h-[60vh] flex flex-col items-center justify-center p-12 text-center">
        <h1 className="font-serif text-3xl mb-4">Piece not found</h1>
        <Link to="/collections" className="underline">Browse all collections</Link>
      </main>
    )
  }

  const variants = product.variants || []
  const activeVariant = variants[selectedVariantIdx] || variants[0]
  const price = activeVariant?.price ?? product.price
  const compareAt = activeVariant?.compareAt ?? product.compareAt
  const images = product.images || []
  const mainImg = images[activeImgIdx] || images[0]

  const onCheckPincode = async (e) => {
    e.preventDefault()
    setPinError('')
    setPinResult(null)
    try {
      const res = await apiFetch('/pincode-check', { method: 'POST', body: JSON.stringify({ pincode }) })
      setPinResult(res)
    } catch (err) {
      setPinError(err.message || 'Invalid pincode')
    }
  }

  const whatsappUrl = buildWhatsAppUrl(site?.settings, product.name, inr(price))

  return (
    <main id="main" className="max-w-6xl mx-auto px-4 py-10">
      <nav aria-label="Breadcrumb" className="text-xs uppercase tracking-widest text-neutral-500 mb-6 flex gap-2">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to={`/collections/${product.category?.slug || ''}`}>{product.category?.name || 'Collections'}</Link>
        <span>/</span>
        <span className="text-neutral-900">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        <div>
          <div className="aspect-[4/5] bg-neutral-100 overflow-hidden rounded">
            {mainImg?.src && <img src={mainImg.src} srcSet={mainImg.srcSet} alt={mainImg.alt || product.name} className="w-full h-full object-cover" />}
          </div>
          {images.length > 1 && (
            <div className="flex gap-3 mt-3 overflow-x-auto">
              {images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveImgIdx(i)}
                  className={`w-16 h-20 rounded overflow-hidden border ${i === activeImgIdx ? 'border-neutral-900' : 'border-transparent'}`}
                >
                  <img src={img.src} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <h1 className="font-serif text-3xl md:text-4xl font-normal mb-2">{product.name}</h1>
          <div className="flex items-baseline gap-3 mb-4">
            <span className="text-2xl font-medium">{inr(price)}</span>
            {compareAt != null && <span className="text-sm line-through text-neutral-400">{inr(compareAt)}</span>}
          </div>
          {product.rating && (
            <p className="text-sm text-neutral-600 mb-4">★ {product.rating.avg} ({product.rating.count} reviews)</p>
          )}
          <p className="text-sm text-neutral-700 leading-relaxed mb-6">{product.description}</p>

          {variants.length > 1 && (
            <div className="mb-6">
              <p className="text-xs uppercase tracking-widest text-neutral-500 mb-2">Size / Variant</p>
              <div className="flex flex-wrap gap-2">
                {variants.map((v, i) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariantIdx(i)}
                    className={`px-4 py-2 text-sm border rounded ${i === selectedVariantIdx ? 'border-neutral-900 bg-neutral-900 text-white' : 'border-neutral-300'}`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {(product.optionGroups || []).map((g) => (
            <div key={g.key} className="mb-5">
              <p className="text-xs uppercase tracking-widest text-neutral-500 mb-2">{g.label}</p>
              <div className="flex flex-wrap gap-2">
                {g.options.map((opt) => {
                  const active = (selectedOptions[g.key] || g.options[0]?.value) === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setSelectedOptions((s) => ({ ...s, [g.key]: opt.value }))}
                      className={`px-3 py-1.5 text-sm border rounded flex items-center gap-2 ${active ? 'border-neutral-900 bg-neutral-900 text-white' : 'border-neutral-300'}`}
                    >
                      {opt.swatch && <span className="w-3 h-3 rounded-full border border-black/20" style={{ background: opt.swatch }} />}
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full text-center py-3.5 bg-neutral-900 text-white text-xs uppercase tracking-widest rounded hover:bg-neutral-800 transition mb-6"
          >
            Enquire on WhatsApp
          </a>

          <form onSubmit={onCheckPincode} className="mb-6">
            <p className="text-xs uppercase tracking-widest text-neutral-500 mb-2">Delivery Check</p>
            <div className="flex gap-2">
              <input
                type="text"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="Enter 6-digit pincode"
                maxLength={6}
                className="border border-neutral-300 rounded px-3 py-2 text-sm flex-1"
              />
              <button type="submit" className="px-4 py-2 border border-neutral-900 text-xs uppercase tracking-widest rounded">
                Check
              </button>
            </div>
            {pinError && <p className="text-xs text-red-600 mt-1">{pinError}</p>}
            {pinResult && (
              <p className="text-xs text-neutral-700 mt-1">
                {pinResult.serviceable ? `Estimated delivery by ${pinResult.estimatedDate} (${pinResult.etaMinDays}–${pinResult.etaMaxDays} working days).` : 'Not serviceable at this pincode.'}
              </p>
            )}
          </form>

          <div className="border-t border-neutral-200 divide-y divide-neutral-200">
            {[
              { id: 'description', title: 'Description', body: product.description },
              { id: 'care', title: 'Material & Care', body: fillTokens(product.careText, product, activeVariant) },
              { id: 'cert', title: 'Certificate', body: fillTokens(product.certificateText, product, activeVariant) },
              { id: 'ship', title: 'Shipping', body: site?.settings?.delivery?.shippingText || '' },
            ].map((acc) => (
              <div key={acc.id} className="py-3">
                <button
                  type="button"
                  onClick={() => setOpenAcc(openAcc === acc.id ? '' : acc.id)}
                  className="w-full flex justify-between items-center text-sm font-medium text-left"
                >
                  <span>{acc.title}</span>
                  <span>{openAcc === acc.id ? '−' : '+'}</span>
                </button>
                {openAcc === acc.id && <p className="text-sm text-neutral-600 mt-2 leading-relaxed">{acc.body}</p>}
              </div>
            ))}
          </div>
        </div>
      </div>

      {related?.youMayLike?.length > 0 && (
        <section className="mt-16">
          <h2 className="font-serif text-2xl mb-6">You May Also Like</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {related.youMayLike.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </main>
  )
}
