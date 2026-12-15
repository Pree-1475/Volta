import { useState } from 'react'
import { Field } from '../../ui/fields/Field'
import { MediaPickerModal } from '../../ui/MediaPickerModal'
import { useThumbs } from '../../ui/useThumbs'
import { emptyVariant, slugify, type Photo, type ProductDetail, type Variant } from './types'

interface Props {
  product: ProductDetail
  onChange: (next: ProductDetail) => void
  categories: Array<{ id: string; name: string }>
  filters: Array<{ key: string; title: string; options: string[] }>
  collections: Array<{ id: string; title: string; type: string }>
}

const num = (v: string) => (v === '' ? null : Number(v))
const swap = <T,>(list: T[], i: number, j: number) => list.map((x, k) => (k === i ? list[j]! : k === j ? list[i]! : x))

function Chips({ options, selected, onToggle }: { options: Array<{ value: string; label: string }>; selected: string[]; onToggle: (value: string) => void }) {
  return (
    <div className="adm-chips">
      {options.map((o) => (
        <label key={o.value} className="adm-chip">
          <input type="checkbox" checked={selected.includes(o.value)} onChange={() => onToggle(o.value)} />
          {o.label}
        </label>
      ))}
    </div>
  )
}

export function ProductForm({ product: p, onChange, categories, filters, collections }: Props) {
  const [picking, setPicking] = useState(false)
  const thumbs = useThumbs(p.media.map((m) => m.mediaId))
  const set = (patch: Partial<ProductDetail>) => onChange({ ...p, ...patch })
  const setVariant = (i: number, patch: Partial<Variant>) => set({ variants: p.variants.map((v, k) => (k === i ? { ...v, ...patch } : v)) })
  const setPhoto = (i: number, patch: Partial<Photo>) => set({ media: p.media.map((m, k) => (k === i ? { ...m, ...patch } : m)) })
  const toggle = (list: string[], value: string) => (list.includes(value) ? list.filter((x) => x !== value) : [...list, value])
  const manual = collections.filter((c) => c.type === 'manual')

  return (
    <>
      <section className="adm-card">
        <h2>Basics</h2>
        <p className="adm-lede">What the product is called and whether it is on sale in the shop.</p>
        <div className="adm-split">
          <Field label="Name">{(id) => <input id={id} className="adm-input" value={p.name} onChange={(e) => set({ name: e.target.value, ...(p.id ? {} : { slug: slugify(e.target.value) }) })} />}</Field>
          <Field label="Address" hint={`The product page will be /product/${p.slug || '…'}`}>{(id) => <input id={id} className="adm-input" value={p.slug} onChange={(e) => set({ slug: e.target.value })} />}</Field>
          <Field label="Category">{(id) => <select id={id} className="adm-select" value={p.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}</Field>
          <Field label="Status" hint="Draft and archived products are hidden from the shop. A product needs a photo to go live.">
            {(id) => <select id={id} className="adm-select" value={p.status} onChange={(e) => set({ status: e.target.value as ProductDetail['status'] })}><option value="draft">Draft</option><option value="active">Active (visible)</option><option value="archived">Archived</option></select>}
          </Field>
        </div>
        <Field label="Description">{(id) => <textarea id={id} className="adm-textarea" value={p.description} onChange={(e) => set({ description: e.target.value })} />}</Field>
        <div className="adm-split">
          <Field label="Material">{(id) => <input id={id} className="adm-input" value={p.material} onChange={(e) => set({ material: e.target.value })} />}</Field>
          <Field label="Silver purity" hint="For silver pieces only, e.g. 999 or 925. Shown as a hallmark note on the product page.">
            {(id) => <input id={id} type="number" className="adm-input" value={p.purity ?? ''} onChange={(e) => set({ purity: num(e.target.value) })} />}
          </Field>
          <Field label="Tag">{(id) => <select id={id} className="adm-select" value={p.badge ?? ''} onChange={(e) => set({ badge: e.target.value === 'new' ? 'new' : null })}><option value="">None</option><option value="new">New</option></select>}</Field>
          <Field label="Featured" hint="Starred products are listed first in the shop, and can fill home-page “Featured products” sections.">{(id) => <label className="adm-check"><input id={id} type="checkbox" checked={p.featured} onChange={(e) => set({ featured: e.target.checked })} /> Feature this product</label>}</Field>
          <Field label="Position" hint="Smaller numbers come first within its category.">{(id) => <input id={id} type="number" className="adm-input" value={p.sortOrder} onChange={(e) => set({ sortOrder: Number(e.target.value) })} />}</Field>
        </div>
      </section>

      <section className="adm-card">
        <h2>Prices</h2>
        <p className="adm-lede">One row per size or option. The shop shows the lowest price. Set “Was” higher than the price to show a discount.</p>
        <table className="adm-table">
          <thead><tr><th>Option name</th><th>SKU</th><th>Price (₹)</th><th>Was (₹)</th><th>In stock</th><th></th></tr></thead>
          <tbody>
            {p.variants.map((v, i) => (
              <tr key={i}>
                <td><input className="adm-input" aria-label="Option name" value={v.label} onChange={(e) => setVariant(i, { label: e.target.value })} /></td>
                <td><input className="adm-input" aria-label="SKU" value={v.sku} onChange={(e) => setVariant(i, { sku: e.target.value })} /></td>
                <td><input type="number" className="adm-input" aria-label="Price" value={v.price} onChange={(e) => setVariant(i, { price: Number(e.target.value) })} /></td>
                <td><input type="number" className="adm-input" aria-label="Was price" value={v.compareAt ?? ''} onChange={(e) => setVariant(i, { compareAt: num(e.target.value) })} /></td>
                <td><input type="number" className="adm-input" aria-label="In stock" placeholder="Not tracked" value={v.stockQty ?? ''} onChange={(e) => setVariant(i, { stockQty: num(e.target.value) })} /></td>
                <td className="adm-end">{p.variants.length > 1 && <button type="button" className="adm-btn adm-btn--danger" aria-label={`Remove ${v.label || 'option'}`} onClick={() => set({ variants: p.variants.filter((_, k) => k !== i) })}>Remove</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <button type="button" className="adm-btn" style={{ marginTop: 12 }} onClick={() => set({ variants: [...p.variants, emptyVariant()] })}>+ Add option</button>
      </section>

      <section className="adm-card">
        <h2>Photos</h2>
        <p className="adm-lede">The first photo is the main picture. Use the arrows to reorder.</p>
        {p.media.map((m, i) => (
          <div key={`${m.mediaId}-${i}`} className="adm-media-row">
            {thumbs.get(m.mediaId) ? <img className="adm-thumb" src={thumbs.get(m.mediaId)} alt="" /> : <span className="adm-thumb adm-thumb--empty">…</span>}
            <select className="adm-select" aria-label="Photo type" value={m.role} onChange={(e) => setPhoto(i, { role: e.target.value as Photo['role'] })}>
              <option value="studio">Studio</option><option value="on_model">On model</option><option value="detail">Close-up</option>
            </select>
            <input className="adm-input" aria-label="Photo description" placeholder="Describe the photo (for accessibility and search)" value={m.alt} onChange={(e) => setPhoto(i, { alt: e.target.value })} />
            <div className="adm-actions">
              <button type="button" className="adm-btn" aria-label="Move earlier" disabled={i === 0} onClick={() => set({ media: swap(p.media, i, i - 1) })}>↑</button>
              <button type="button" className="adm-btn" aria-label="Move later" disabled={i === p.media.length - 1} onClick={() => set({ media: swap(p.media, i, i + 1) })}>↓</button>
              <button type="button" className="adm-btn adm-btn--danger" onClick={() => set({ media: p.media.filter((_, k) => k !== i) })}>Remove</button>
            </div>
          </div>
        ))}
        <button type="button" className="adm-btn" style={{ marginTop: 12 }} onClick={() => setPicking(true)}>+ Add photo</button>
        <MediaPickerModal open={picking} onClose={() => setPicking(false)} onSelect={(item) => set({ media: [...p.media, { mediaId: item.id, alt: item.altDefault || p.name, role: 'studio' }] })} />
      </section>

      {(filters.length > 0 || manual.length > 0) && (
        <section className="adm-card">
          <h2>Where it shows up</h2>
          <p className="adm-lede">Tick the values that describe this product. They power the filters in the shop sidebar and the collections.</p>
          {filters.map((f) => (
            <fieldset key={f.key} className="adm-field" style={{ border: 0, padding: 0, margin: '0 0 16px' }}>
              <legend style={{ fontSize: 12, fontWeight: 500, marginBottom: 6 }}>{f.title}</legend>
              <Chips options={f.options.map((o) => ({ value: o, label: o }))} selected={p.attributes[f.key] ?? []} onToggle={(o) => set({ attributes: { ...p.attributes, [f.key]: toggle(p.attributes[f.key] ?? [], o) } })} />
            </fieldset>
          ))}
          {manual.length > 0 && (
            <fieldset className="adm-field" style={{ border: 0, padding: 0, margin: 0 }}>
              <legend style={{ fontSize: 12, fontWeight: 500, marginBottom: 6 }}>Collections</legend>
              <Chips options={manual.map((c) => ({ value: c.id, label: c.title }))} selected={p.collectionIds} onToggle={(id) => set({ collectionIds: toggle(p.collectionIds, id) })} />
              <span className="adm-help">Automatic collections add products by themselves from their rules.</span>
            </fieldset>
          )}
        </section>
      )}

      <section className="adm-card">
        <h2>Search engines</h2>
        <p className="adm-lede">How this product looks on Google. Leave empty to use the name and description.</p>
        <Field label="Title">{(id) => <input id={id} className="adm-input" value={p.seoTitle} onChange={(e) => set({ seoTitle: e.target.value })} />}</Field>
        <Field label="Description">{(id) => <textarea id={id} className="adm-textarea" value={p.seoDescription} onChange={(e) => set({ seoDescription: e.target.value })} />}</Field>
      </section>
    </>
  )
}
