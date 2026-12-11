import { z } from 'zod'
import { href, slug, status } from './common'

const optionalId = z.string().uuid().nullable().default(null)
const rupees = z.number().min(0).max(10_000_000)

// ---- Auth / users -----------------------------------------------------------
export const role = z.enum(['owner', 'editor'])
export type Role = z.infer<typeof role>
export const loginInput = z.object({ username: z.string().trim().toLowerCase().min(1).max(40), password: z.string().min(1).max(200) })
export const passwordField = z.string().min(10, 'Use at least 10 characters').max(200)
/** The sign-in ID: lowercase letters, numbers, dots, dashes and underscores. */
export const usernameField = z.string().trim().toLowerCase().min(3, 'At least 3 characters').max(40).regex(/^[a-z0-9._-]+$/, 'Use letters, numbers, . - _ only')
export const userCreateInput = z.object({ username: usernameField, name: z.string().trim().min(1).max(80), role, password: passwordField })
export const userUpdateInput = z.object({ name: z.string().trim().min(1).max(80), role, active: z.boolean(), password: passwordField.optional() })
export const changePasswordInput = z.object({ currentPassword: z.string().min(1), newPassword: passwordField })

// ---- Catalogue ---------------------------------------------------------------
export const optionGroup = z.object({
  label: z.string().trim().min(1).max(40),
  values: z.array(z.object({ label: z.string().trim().min(1).max(40), swatch: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional().or(z.literal('')) })).min(1).max(20),
})
export type OptionGroup = z.infer<typeof optionGroup>

export const categoryInput = z.object({
  slug,
  name: z.string().trim().min(1).max(60),
  description: z.string().trim().max(600).default(''),
  imageId: optionalId,
  status: status.default('active'),
  sortOrder: z.number().int().default(0),
  optionGroups: z.array(optionGroup).max(4).default([]),
  careText: z.string().trim().max(1200).default(''),
  certificateText: z.string().trim().max(1200).default(''),
})

export const variantInput = z.object({
  id: z.string().uuid().optional(),
  label: z.string().trim().min(1).max(60),
  sku: z.string().trim().max(60).default(''),
  price: rupees,
  compareAt: rupees.nullable().default(null),
  weightG: z.number().min(0).max(100000).nullable().default(null),
  heightIn: z.number().min(0).max(1000).nullable().default(null),
  /** null means stock is not tracked. */
  stockQty: z.number().int().min(0).nullable().default(null),
})

export const mediaRole = z.enum(['studio', 'on_model', 'detail'])
export const productMediaInput = z.object({ mediaId: z.string().uuid(), alt: z.string().trim().max(300).default(''), role: mediaRole.default('studio') })

export const productInput = z
  .object({
    slug,
    name: z.string().trim().min(1).max(120),
    categoryId: z.string().uuid(),
    description: z.string().trim().max(4000).default(''),
    material: z.string().trim().max(160).default(''),
    purity: z.number().int().min(1).max(999).nullable().default(null),
    badge: z.enum(['new']).nullable().default(null),
    status: status.default('draft'),
    sortOrder: z.number().int().default(0),
    attributes: z.record(z.array(z.string().trim().min(1).max(60)).max(12)).default({}),
    seoTitle: z.string().trim().max(120).default(''),
    seoDescription: z.string().trim().max(300).default(''),
    variants: z.array(variantInput).min(1, 'Add at least one price').max(12),
    media: z.array(productMediaInput).max(12).default([]),
    collectionIds: z.array(z.string().uuid()).max(30).default([]),
  })
  .superRefine((p, ctx) => {
    if (p.status === 'active' && p.media.length === 0) ctx.addIssue({ code: 'custom', path: ['media'], message: 'Add at least one photo before making the product live' })
    p.variants.forEach((v, i) => {
      if (v.compareAt !== null && v.compareAt <= v.price) ctx.addIssue({ code: 'custom', path: ['variants', i, 'compareAt'], message: 'Compare-at price must be higher than the price' })
    })
  })
export type ProductInput = z.infer<typeof productInput>

export const collectionRule = z.object({
  categorySlugs: z.array(slug).default([]),
  attributes: z.record(z.array(z.string())).default({}),
  badge: z.enum(['new']).nullable().default(null),
  minPrice: rupees.nullable().default(null),
  maxPrice: rupees.nullable().default(null),
})
export type CollectionRule = z.infer<typeof collectionRule>

export const collectionInput = z.object({
  slug,
  title: z.string().trim().min(1).max(80),
  description: z.string().trim().max(4000).default(''),
  heroMediaId: optionalId,
  type: z.enum(['manual', 'smart']).default('manual'),
  rule: collectionRule.default({}),
  /** Show this collection as a checkbox in the shop page filters. */
  filterable: z.boolean().default(false),
  status: status.default('active'),
  sortOrder: z.number().int().default(0),
  productIds: z.array(z.string().uuid()).max(500).default([]),
  seoTitle: z.string().trim().max(120).default(''),
  seoDescription: z.string().trim().max(300).default(''),
})

export const filterDefinitionInput = z.object({
  key: slug,
  title: z.string().trim().min(1).max(40),
  options: z.array(z.string().trim().min(1).max(60)).min(1).max(30),
  sortOrder: z.number().int().default(0),
})

// ---- Reviews / audience ----------------------------------------------------------
export const reviewInput = z.object({
  productId: optionalId,
  author: z.string().trim().min(1).max(80),
  city: z.string().trim().max(80).default(''),
  rating: z.number().int().min(1).max(5),
  body: z.string().trim().min(1).max(2000),
  status: z.enum(['pending', 'approved', 'rejected']).default('pending'),
  featured: z.boolean().default(false),
  source: z.string().trim().max(60).default(''),
})
export const subscribeInput = z.object({ email: z.string().trim().toLowerCase().email().max(200) })

// ---- Pages -----------------------------------------------------------------------
export const pageTemplate = z.enum(['home', 'content', 'collection'])
export const pageSeo = z.object({ title: z.string().trim().max(120).default(''), description: z.string().trim().max(300).default(''), imageId: optionalId })
export const pageInput = z.object({ slug: z.string().trim().min(1).max(120).regex(/^(?:[a-z0-9]+(?:-[a-z0-9]+)*|)$/, 'Use lowercase letters, numbers and hyphens'), title: z.string().trim().min(1).max(120), template: pageTemplate, seo: pageSeo.default({}) })
export type PageInput = z.infer<typeof pageInput>

export const redirectInput = z.object({
  fromPath: z.string().trim().min(1).max(300).regex(/^\//, 'Start with /'),
  toPath: href.refine((v) => v !== '', 'Required'),
  statusCode: z.union([z.literal(301), z.literal(302)]).default(301),
})

// ---- Public query params ------------------------------------------------------------
export const productListQuery = z.object({
  category: z.string().optional(),
  collection: z.string().optional(),
  q: z.string().trim().max(100).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(100),
  offset: z.coerce.number().int().min(0).default(0),
})
export const pincodeInput = z.object({ pincode: z.string().regex(/^[1-9]\d{5}$/, 'Enter a valid 6-digit pincode') })
