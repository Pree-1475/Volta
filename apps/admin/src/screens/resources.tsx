import type { FieldSpec } from '@volta/shared'
import { Resource, type ResourceConfig, type Row } from './Resource'

const opts = (...values: string[]) => values.map((v) => ({ value: v, label: v[0]!.toUpperCase() + v.slice(1) }))
const STATUS: FieldSpec = { key: 'status', label: 'Status', type: 'select', width: 'half', options: opts('active', 'draft', 'archived'), hint: 'Only active items appear in the shop.' }
const ORDER: FieldSpec = { key: 'sortOrder', label: 'Position', type: 'number', width: 'half', hint: 'Smaller numbers come first.' }
const SEO = (title: string, description: string): FieldSpec[] => [{ key: title, label: 'Search-engine title', type: 'text' }, { key: description, label: 'Search-engine description', type: 'textarea' }]
const badge = (v: unknown) => <span className={`adm-badge adm-badge--${String(v)}`}>{String(v)}</span>

const imageForm = (row: Row, from: string) => ({ mediaId: (row[from] as string | null) ?? null, alt: '' })
const imageId = (form: Row, key: string) => (form[key] as { mediaId?: string | null } | undefined)?.mediaId ?? null
const withoutKeys = (form: Row, ...keys: string[]) => Object.fromEntries(Object.entries(form).filter(([k]) => !keys.includes(k)))

const categories: ResourceConfig = {
  title: 'Categories', singular: 'category', path: '/categories',
  lede: 'The kinds of piece products belong to (Antique Necklace, Kundan Earring…). Each has its own page, picture, and the size or colour choices shoppers pick. To file categories under headings on the shop menu, use Shop → Category groups. To show some first on the home page, use Shop → Featured.',
  columns: [{ label: 'Name', cell: (r) => <strong>{String(r.name)}</strong> }, { label: 'Address', cell: (r) => `/${String(r.slug)}` }, { label: 'Featured', cell: (r) => (r.featured ? '★ Featured' : '') }, { label: 'Status', cell: (r) => badge(r.status) }],
  blank: { name: '', slug: '', description: '', image: { mediaId: null, alt: '' }, status: 'active', sortOrder: 0, featured: false, optionGroups: [], careText: '', certificateText: '' },
  sections: [
    {
      title: 'Basics', lede: 'The name and page of this category.',
      fields: [
        { key: 'name', label: 'Name', type: 'text', width: 'half' },
        { key: 'slug', label: 'Address', type: 'text', width: 'half', hint: 'Lowercase letters, numbers and hyphens, e.g. "earrings". Changing it changes the page link.' },
        { key: 'description', label: 'Description', type: 'textarea' },
        { key: 'image', label: 'Picture', type: 'image' },
        STATUS, ORDER,
      ],
    },
    {
      title: 'Choices on product pages', lede: 'Sizes, colours or finishes shoppers pick. Leave empty if the category has none.',
      fields: [{
        key: 'optionGroups', label: 'Choices', type: 'list', itemLabel: 'Choice', itemTitleKey: 'label', max: 4,
        newItem: () => ({ label: '', values: [{ label: '', swatch: '' }] }),
        fields: [
          { key: 'label', label: 'Name', type: 'text' },
          { key: 'values', label: 'Options', type: 'list', itemLabel: 'Option', itemTitleKey: 'label', min: 1, max: 20, newItem: () => ({ label: '', swatch: '' }), fields: [{ key: 'label', label: 'Option', type: 'text', width: 'half' }, { key: 'swatch', label: 'Colour swatch (optional)', type: 'text', width: 'half', hint: 'Like #c9a24b' }] },
        ],
      }],
    },
    {
      title: 'Care and authenticity', lede: 'Shown in the accordion on every product page of this category.',
      fields: [{ key: 'careText', label: 'Care instructions', type: 'textarea' }, { key: 'certificateText', label: 'Certificate / authenticity text', type: 'textarea' }],
    },
  ],
  toForm: (r) => ({ ...r, image: imageForm(r, 'imageId') }),
  toBody: (f) => ({ ...withoutKeys(f, 'image'), imageId: imageId(f, 'image') }),
}

const collections: ResourceConfig = {
  title: 'Collections', singular: 'collection', path: '/collections', detail: true,
  lede: 'Hand-picked or automatic groups of products with their own page, such as Best Sellers or New Arrivals.',
  columns: [{ label: 'Title', cell: (r) => <strong>{String(r.title)}</strong> }, { label: 'Address', cell: (r) => `/collections/${String(r.slug)}` }, { label: 'Type', cell: (r) => String(r.type) }, { label: 'Status', cell: (r) => badge(r.status) }],
  blank: { title: '', slug: '', description: '', hero: { mediaId: null, alt: '' }, type: 'manual', rule: { categorySlugs: [], badge: '', minPrice: null, maxPrice: null }, filterable: false, status: 'active', sortOrder: 0, productIds: [], seoTitle: '', seoDescription: '' },
  sections: [
    {
      title: 'Basics', lede: 'What the collection is called and its page.',
      fields: [
        { key: 'title', label: 'Title', type: 'text', width: 'half' },
        { key: 'slug', label: 'Address', type: 'text', width: 'half', hint: 'Lowercase letters, numbers and hyphens. The page is /collections/<address>.' },
        { key: 'description', label: 'Description', type: 'textarea' },
        { key: 'hero', label: 'Banner image', type: 'image' },
        STATUS, ORDER,
      ],
    },
    {
      title: 'Products', lede: 'Choose the products yourself, or let rules pick them.',
      fields: [
        { key: 'type', label: 'How products get in', type: 'select', options: [{ value: 'manual', label: 'I pick the products' }, { value: 'smart', label: 'Automatic, by rules' }] },
        { key: 'productIds', label: 'Products', type: 'productList', showIf: { key: 'type', equals: 'manual' } },
        {
          key: 'rule', label: 'Rules', type: 'group', showIf: { key: 'type', equals: 'smart' }, fields: [
            { key: 'categorySlugs', label: 'Categories', type: 'categoryList', hint: 'Leave empty for all categories.' },
            { key: 'badge', label: 'Only products tagged', type: 'select', options: [{ value: 'new', label: 'New' }] },
            { key: 'minPrice', label: 'Lowest price (₹)', type: 'number', width: 'half' },
            { key: 'maxPrice', label: 'Highest price (₹)', type: 'number', width: 'half' },
          ],
        },
        { key: 'filterable', label: 'Show as a filter on the shop page', type: 'bool' },
      ],
    },
    { title: 'Search engines', lede: 'How this collection looks on Google. Leave empty to use the title and description.', fields: SEO('seoTitle', 'seoDescription') },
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
  sections: [{
    title: 'Filter', lede: 'A name shoppers see, and the values they can tick.',
    fields: [
      { key: 'title', label: 'Name shown in the shop', type: 'text', width: 'half', hint: 'For example "Colour" or "Occasion".' },
      { key: 'key', label: 'Key', type: 'text', width: 'half', hint: 'Lowercase letters, numbers and hyphens. It cannot be changed later.' },
      { key: 'options', label: 'Options', type: 'list', itemLabel: 'Option', itemTitleKey: 'label', min: 1, max: 30, newItem: () => ({ label: '' }), fields: [{ key: 'label', label: 'Option', type: 'text' }] },
      ORDER,
    ],
  }],
  toForm: (r) => ({ ...r, options: (r.options as string[]).map((label) => ({ label })) }),
  toBody: (f) => ({ ...f, options: (f.options as Array<{ label: string }>).map((o) => o.label) }),
}

const redirects: ResourceConfig = {
  title: 'Redirects', singular: 'redirect', path: '/redirects',
  lede: 'Send visitors from an old web address to a new one, so links and Google results keep working.',
  columns: [{ label: 'From', cell: (r) => String(r.fromPath) }, { label: 'To', cell: (r) => String(r.toPath) }, { label: 'Type', cell: (r) => (r.statusCode === 301 ? 'Permanent (301)' : 'Temporary (302)') }],
  blank: { fromPath: '', toPath: '', statusCode: '301' },
  sections: [{
    title: 'Redirect', lede: 'Visitors who open the old address land on the new one.',
    fields: [
      { key: 'fromPath', label: 'Old address', type: 'text', width: 'half', hint: 'Starts with /, e.g. /old-rings' },
      { key: 'toPath', label: 'Send visitors to', type: 'link', width: 'half' },
      { key: 'statusCode', label: 'Type', type: 'select', options: [{ value: '301', label: 'Permanent (301): the old page has moved for good' }, { value: '302', label: 'Temporary (302)' }] },
    ],
  }],
  toForm: (r) => ({ ...r, statusCode: String(r.statusCode) }),
  toBody: (f) => ({ ...f, statusCode: Number(f.statusCode) }),
}

export const Categories = () => <Resource config={categories} />
export const Collections = () => <Resource config={collections} />
export const Filters = () => <Resource config={filters} />
export const Redirects = () => <Resource config={redirects} />
