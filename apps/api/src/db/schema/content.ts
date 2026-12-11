import { index, integer, jsonb, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core'
import type { Block } from '@volta/shared'
import { users } from './auth'
import { createdAt, id, updatedAt } from './columns'

export interface PageSeo { title: string; description: string; imageId: string | null }

export const pages = pgTable('pages', {
  id: id(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  template: text('template', { enum: ['home', 'content', 'collection'] }).notNull().default('content'),
  seo: jsonb('seo').$type<PageSeo>().notNull().default({ title: '', description: '', imageId: null }),
  /** The working copy the editor changes. Live visitors only ever see `publishedVersionId`. */
  draftBlocks: jsonb('draft_blocks').$type<Block[]>().notNull().default([]),
  /** Null means the page is not live. */
  publishedVersionId: uuid('published_version_id'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

/** Immutable snapshots created on publish. Restoring copies a snapshot back into `draftBlocks`. */
export const pageVersions = pgTable(
  'page_versions',
  {
    id: id(),
    pageId: uuid('page_id').notNull().references(() => pages.id, { onDelete: 'cascade' }),
    number: integer('number').notNull(),
    blocks: jsonb('blocks').$type<Block[]>().notNull(),
    seo: jsonb('seo').$type<PageSeo>().notNull(),
    title: text('title').notNull(),
    note: text('note').notNull().default(''),
    createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
  },
  (t) => [unique('page_version_number_unique').on(t.pageId, t.number), index('page_versions_page_idx').on(t.pageId)],
)

/** Header, footer, announcement bar, trust items, and site settings. Same draft/publish idea as pages. */
export const globals = pgTable('globals', {
  key: text('key').primaryKey(),
  published: jsonb('published').$type<unknown>().notNull(),
  draft: jsonb('draft').$type<unknown>(),
  updatedAt: updatedAt(),
})
