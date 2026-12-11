import { index, integer, jsonb, pgTable, text, uuid } from 'drizzle-orm/pg-core'
import { users } from './auth'
import { createdAt, id } from './columns'

export interface MediaVariant { width: number; key: string }

export const media = pgTable(
  'media',
  {
    id: id(),
    /** Folder in storage; variants are stored beneath it. */
    storageKey: text('storage_key').notNull().unique(),
    filename: text('filename').notNull(),
    mime: text('mime').notNull(),
    width: integer('width').notNull(),
    height: integer('height').notNull(),
    bytes: integer('bytes').notNull(),
    altDefault: text('alt_default').notNull().default(''),
    variants: jsonb('variants').$type<MediaVariant[]>().notNull().default([]),
    uploadedBy: uuid('uploaded_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
  },
  (t) => [index('media_created_idx').on(t.createdAt)],
)
