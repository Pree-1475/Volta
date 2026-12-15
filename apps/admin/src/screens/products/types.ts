export interface ProductRow {
  id: string
  slug: string
  name: string
  status: 'draft' | 'active' | 'archived'
  price: number
  category: { id: string; name: string; slug: string } | null
  variantCount: number
  mediaCount: number
  primaryMediaId: string | null
  featured: boolean
}

export interface Variant { id?: string; label: string; sku: string; price: number; compareAt: number | null; weightG: number | null; heightIn: number | null; stockQty: number | null }
export interface Photo { mediaId: string; alt: string; role: 'studio' | 'on_model' | 'detail' }

export interface ProductDetail {
  id?: string
  slug: string
  name: string
  categoryId: string
  description: string
  material: string
  purity: number | null
  badge: 'new' | null
  featured: boolean
  status: 'draft' | 'active' | 'archived'
  sortOrder: number
  /** Filter key → ticked option names. */
  attributes: Record<string, string[]>
  seoTitle: string
  seoDescription: string
  variants: Variant[]
  media: Photo[]
  collectionIds: string[]
}

export const emptyVariant = (): Variant => ({ label: '', sku: '', price: 999, compareAt: null, weightG: null, heightIn: null, stockQty: null })

export const emptyProduct = (categoryId = ''): ProductDetail => ({
  slug: '', name: '', categoryId, description: '', material: '', purity: null, badge: null, featured: false, status: 'draft', sortOrder: 0,
  attributes: {}, seoTitle: '', seoDescription: '', variants: [{ ...emptyVariant(), label: 'Standard' }], media: [], collectionIds: [],
})

export const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
