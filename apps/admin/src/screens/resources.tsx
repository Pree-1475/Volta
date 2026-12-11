import type { FieldSpec } from '@volta/shared'
import { Resource, type ResourceConfig, type Row } from './Resource'

const opts = (...values: string[]) => values.map((v) => ({ value: v, label: v[0]!.toUpperCase() + v.slice(1) }))
const STATUS: FieldSpec = { key: 'status', label: 'Status', type: 'select', options: opts('active', 'draft', 'archived'), hint: 'Only active items appear in the shop.' }
const ORDER: FieldSpec = { key: 'sortOrder', label: 'Position', type: 'number', hint: 'Smaller numbers come first.' }
const badge = (v: unknown) => <span className={`adm-badge adm-badge--${String(v)}`}>{String(v)}</span>

const imageForm = (row: Row, from: string) => ({ mediaId: (row[from] as string | null) ?? null, alt: '' })
const imageId = (form: Row, key: string) => (form[key] as { mediaId?: string | null } | undefined)?.mediaId ?? null
const withoutKeys = (form: Row, ...keys: string[]) => Object.fromEntries(Object.entries(form).filter(([k]) => !keys.includes(k)))

const categories: ResourceConfig = {
  title: 'Categories', singular: 'category', path: '/categories',
  lede: 'The groups products belong to (Rings, Necklaces…). Each has its own page, picture, and the size or colour choices shoppers pick.',
  columns: [{ label: 'Name', cell: (r) => <strong>{String(r.name)}</strong> }, { label: 'Address', cell: (r) => `/${String(r.slug)}` }, { label: 'Status', cell: (r) => badge(r.status) }],
  blank: { name: '', slug: '', description: '', image: { mediaId: null, alt: '' }, status: 'active', sortOrder: 0, optionGroups: [], careText: '', certificateText: '' },
  fields: [
    { key: 'name', label: 'Name', type: 'text' },
    { key: 'slug', label: 'Address', type: 'text', hint: 'Lowercase letters, numbers and hyphens, e.g. "earrings". Changing it changes the page link.' },
    { key: 'description', label: 'Description', type: 'textarea' },
    { key: 'image', label: 'Image', type: 'image' },
    STATUS, ORDER,
    {
      key: 'optionGroups', label: 'Choices shoppers pick (size, colour…)', type: 'list', itemLabel: 'Choice', itemTitleKey: 'label', max: 4,
      newItem: () => ({ label: '', values: [{ label: '', swatch: '' }] }),
      fields: [
        { key: 'label', label: 'Name', type: 'text' },
        { key: 'values', label: 'Options', type: 'list', itemLabel: 'Option', itemTitleKey: 'label', min: 1, max: 20, newItem: () => ({ label: '', swatch: '' }), fields: [{ key: 'label', label: 'Option', type: 'text' }, { key: 'swatch', label: 'Colour swatch (optional, like #c9a24b)', type: 'text' }] },
      ],
    },
    { key: 'careText', label: 'Care instructions', type: 'textarea' },
    { key: 'certificateText', label: 'Certificate / authenticity text', type: 'textarea' },
  ],
  toForm: (r) => ({ ...r, image: imageForm(r, 'imageId') }),
  toBody: (f) => ({ ...withoutKeys(f, 'image'), imageId: imageId(f, 'image') }),
}

const collections: ResourceConfig = {
  title: 'Collections', singular: 'collection', path: '/collections', detail: true, needsProducts: true,
  lede: 'Hand-picked or automatic groups of products with their own page, such as Best Sellers or New Arrivals.',
  columns: [{ label: 'Title', cell: (r) => <strong>{String(r.title)}</strong> }, { label: 'Address', cell: (r) => `/collections/${String(r.slug)}` }, { label: 'Type', cell: (r) => String(r.type) }, { label: 'Status', cell: (r) => badge(r.status) }],
  blank: { title: '', slug: '', description: '', hero: { mediaId: null, alt: '' }, type: 'manual', rule: { categorySlugs: [], badge: '', minPrice: null, maxPrice: null }, filterable: false, status: 'active', sortOrder: 0, productIds: [], seoTitle: '', seoDescription: '' },
  fields: [
    { key: 'title', label: 'Title', type: 'text' },
    { key: 'slug', label: 'Address', type: 'text', hint: 'Lowercase letters, numbers and hyphens. The page is /collections/<address>.' },
    { key: 'description', label: 'Description', type: 'textarea' },
    { key: 'hero', label: 'Banner image', type: 'image' },
    { key: 'type', label: 'How products get in', type: 'select', options: [{ value: 'manual', label: 'I pick the products' }, { value: 'smart', label: 'Automatic, by rules' }] },
    { key: 'productIds', label: 'Products', type: 'productList', showIf: { key: 'type', equals: 'manual' } },
    {
      key: 'rule', label: 'Rules', type: 'group', showIf: { key: 'type', equals: 'smart' }, fields: [
        { key: 'categorySlugs', label: 'Categories', type: 'categoryList', hint: 'Leave empty for all categories.' },
        { key: 'badge', label: 'Only products tagged', type: 'select', options: [{ value: 'new', label: 'New' }] },
        { key: 'minPrice', label: 'Lowest price (₹)', type: 'number' },
        { key: 'maxPrice', label: 'Highest price (₹)', type: 'number' },
      ],
    },
    { key: 'filterable', label: 'Show as a filter on the shop page', type: 'bool' },
    STATUS, ORDER,
    { key: 'seoTitle', label: 'Search-engine title', type: 'text' },
    { key: 'seoDescription', label: 'Search-engine description', type: 'textarea' },
  ],
  toForm: (r) => ({ ...r, hero: imageForm(r, 'heroMediaId') }),
  toBody: (f) => {
    const rule = (f.rule ?? {}) as Row
    return { ...withoutKeys(f, 'hero'), heroMediaId: imageId(f, 'hero'), rule: { ...rule, badge: rule.badge || null } }
  },
}

const filters: ResourceConfig = {
  title: 'Filters', singular: 'filter', path: '/filters', idKey: 'key', lockedOnEdit: ['key'],
  lede: 'The tick-box filters in the shop sidebar, like Colour. After adding one, tick its values on each product.',
  columns: [{ label: 'Name', cell: (r) => <strong>{String(r.title)}</strong> }, { label: 'Options', cell: (r) => (r.options as string[]).join(', ') }],
  blank: { key: '', title: '', options: [{ label: '' }], sortOrder: 0 },
  fields: [
    { key: 'title', label: 'Name shown in the shop', type: 'text', hint: 'For example "Colour" or "Occasion".' },
    { key: 'key', label: 'Key', type: 'text', hint: 'Lowercase letters, numbers and hyphens. Products use this to record their value. It cannot be changed later.' },
    { key: 'options', label: 'Options', type: 'list', itemLabel: 'Option', itemTitleKey: 'label', min: 1, max: 30, newItem: () => ({ label: '' }), fields: [{ key: 'label', label: 'Option', type: 'text' }] },
    ORDER,
  ],
  toForm: (r) => ({ ...r, options: (r.options as string[]).map((label) => ({ label })) }),
  toBody: (f) => ({ ...f, options: (f.options as Array<{ label: string }>).map((o) => o.label) }),
}

const redirects: ResourceConfig = {
  title: 'Redirects', singular: 'redirect', path: '/redirects',
  lede: 'Send visitors from an old web address to a new one, so links and Google results keep working.',
  columns: [{ label: 'From', cell: (r) => String(r.fromPath) }, { label: 'To', cell: (r) => String(r.toPath) }, { label: 'Type', cell: (r) => (r.statusCode === 301 ? 'Permanent (301)' : 'Temporary (302)') }],
  blank: { fromPath: '', toPath: '', statusCode: '301' },
  fields: [
    { key: 'fromPath', label: 'Old address', type: 'text', hint: 'Starts with /, e.g. /old-rings' },
    { key: 'toPath', label: 'Send visitors to', type: 'link' },
    { key: 'statusCode', label: 'Type', type: 'select', options: [{ value: '301', label: 'Permanent (301), the old page has moved for good' }, { value: '302', label: 'Temporary (302)' }] },
  ],
  toForm: (r) => ({ ...r, statusCode: String(r.statusCode) }),
  toBody: (f) => ({ ...f, statusCode: Number(f.statusCode) }),
}

const reviews: ResourceConfig = {
  title: 'Reviews', singular: 'review', path: '/reviews', needsProducts: true,
  lede: 'Customer feedback shown on the shop. Only add reviews customers actually gave you.',
  columns: [{ label: 'Author', cell: (r) => String(r.author) }, { label: 'Rating', cell: (r) => '★'.repeat(Number(r.rating)) }, { label: 'Review', cell: (r) => String(r.body).slice(0, 90) }, { label: 'Status', cell: (r) => <span className="adm-badge">{String(r.status)}</span> }],
  blank: { author: '', city: '', rating: 5, body: '', status: 'approved', featured: false, productId: '', source: '' },
  fields: [
    { key: 'author', label: 'Customer name', type: 'text' },
    { key: 'city', label: 'City', type: 'text' },
    { key: 'rating', label: 'Rating (1 to 5)', type: 'number' },
    { key: 'body', label: 'Review', type: 'textarea' },
    { key: 'productId', label: 'About product (optional)', type: 'productRef' },
    { key: 'status', label: 'Status', type: 'select', options: [{ value: 'approved', label: 'Approved (shown in the shop)' }, { value: 'pending', label: 'Pending' }, { value: 'rejected', label: 'Rejected' }] },
    { key: 'featured', label: 'Feature on the home page', type: 'bool' },
    { key: 'source', label: 'Where it came from (optional)', type: 'text', hint: 'For example "Instagram" or "WhatsApp".' },
  ],
  toForm: (r) => ({ ...r, productId: r.productId ?? '' }),
  toBody: (f) => ({ ...f, productId: f.productId || null }),
}

export const Categories = () => <Resource config={categories} />
export const Collections = () => <Resource config={collections} />
export const Filters = () => <Resource config={filters} />
export const Redirects = () => <Resource config={redirects} />
export const Reviews = () => <Resource config={reviews} />
