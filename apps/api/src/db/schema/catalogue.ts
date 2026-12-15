import { boolean, index, integer, jsonb, pgTable, primaryKey, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import type { CollectionRule, OptionGroup } from '@volta/shared'
import { createdAt, id, updatedAt } from './columns'
import { media } from './media'

const statusCol = () => text('status', { enum: ['draft', 'active', 'archived'] }).notNull().default('draft')

/** Shelves the shop menu files categories under (Necklaces, Earrings…), so a long list of categories stays easy to browse. */
export const categoryGroups = pgTable('category_groups', {
  id: id(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

export const categories = pgTable('categories', {
  id: id(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  imageId: uuid('image_id').references(() => media.id, { onDelete: 'set null' }),
  status: statusCol(),
  sortOrder: integer('sort_order').notNull().default(0),
  /** Picked by the owner to be shown first on the home page and the shop page (Featured screen in the admin). */
  featured: boolean('featured').notNull().default(false),
  /** The menu shelf this category sits on; empty means it is listed under "More". Position within the shelf is groupOrder. */
  groupId: uuid('group_id').references(() => categoryGroups.id, { onDelete: 'set null' }),
  groupOrder: integer('group_order').notNull().default(0),
  /** Size / length / finish selectors shown on the product page. They do not change price. */
  optionGroups: jsonb('option_groups').$type<OptionGroup[]>().notNull().default([]),
  careText: text('care_text').notNull().default(''),
  certificateText: text('certificate_text').notNull().default(''),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

export const products = pgTable(
  'products',
  {
    id: id(),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    categoryId: uuid('category_id').notNull().references(() => categories.id, { onDelete: 'restrict' }),
    description: text('description').notNull().default(''),
    material: text('material').notNull().default(''),
    purity: integer('purity'),
    badge: text('badge', { enum: ['new'] }),
    featured: boolean('featured').notNull().default(false),
    status: statusCol(),
    sortOrder: integer('sort_order').notNull().default(0),
    attributes: jsonb('attributes').$type<Record<string, string[]>>().notNull().default({}),
    seoTitle: text('seo_title').notNull().default(''),
    seoDescription: text('seo_description').notNull().default(''),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('products_category_idx').on(t.categoryId), index('products_status_idx').on(t.status)],
)

export const productVariants = pgTable(
  'product_variants',
  {
    id: id(),
    productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
    label: text('label').notNull(),
    sku: text('sku').notNull().default(''),
    pricePaise: integer('price_paise').notNull(),
    compareAtPaise: integer('compare_at_paise'),
    weightG: integer('weight_g'),
    heightIn: integer('height_in'),
    stockQty: integer('stock_qty'),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (t) => [index('variants_product_idx').on(t.productId)],
)

export const productMedia = pgTable(
  'product_media',
  {
    productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
    mediaId: uuid('media_id').notNull().references(() => media.id, { onDelete: 'restrict' }),
    alt: text('alt').notNull().default(''),
    role: text('role', { enum: ['studio', 'on_model', 'detail'] }).notNull().default('studio'),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.productId, t.mediaId] })],
)

export const collections = pgTable('collections', {
  id: id(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  description: text('description').notNull().default(''),
  heroMediaId: uuid('hero_media_id').references(() => media.id, { onDelete: 'set null' }),
  type: text('type', { enum: ['manual', 'smart'] }).notNull().default('manual'),
  rule: jsonb('rule').$type<CollectionRule>().notNull().default({ categorySlugs: [], attributes: {}, badge: null, minPrice: null, maxPrice: null }),
  filterable: boolean('filterable').notNull().default(false),
  status: statusCol(),
  sortOrder: integer('sort_order').notNull().default(0),
  seoTitle: text('seo_title').notNull().default(''),
  seoDescription: text('seo_description').notNull().default(''),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

export const collectionProducts = pgTable(
  'collection_products',
  {
    collectionId: uuid('collection_id').notNull().references(() => collections.id, { onDelete: 'cascade' }),
    productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.collectionId, t.productId] }), index('collection_products_product_idx').on(t.productId)],
)

/** Defines which attribute groups appear in the shop page sidebar, and which values are allowed on products. */
export const filterDefinitions = pgTable('filter_definitions', {
  key: text('key').primaryKey(),
  title: text('title').notNull(),
  options: jsonb('options').$type<string[]>().notNull().default([]),
  sortOrder: integer('sort_order').notNull().default(0),
})

export const reviews = pgTable(
  'reviews',
  {
    id: id(),
    productId: uuid('product_id').references(() => products.id, { onDelete: 'cascade' }),
    author: text('author').notNull(),
    city: text('city').notNull().default(''),
    rating: integer('rating').notNull(),
    body: text('body').notNull(),
    status: text('status', { enum: ['pending', 'approved', 'rejected'] }).notNull().default('pending'),
    featured: boolean('featured').notNull().default(false),
    source: text('source').notNull().default(''),
    createdAt: createdAt(),
  },
  (t) => [index('reviews_product_idx').on(t.productId), uniqueIndex('reviews_unique_idx').on(t.productId, t.author, t.body)],
)
