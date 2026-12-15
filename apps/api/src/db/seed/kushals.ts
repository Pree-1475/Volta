import fs from 'node:fs/promises'
import path from 'node:path'
import { and, eq, like } from 'drizzle-orm'
import type { Executor } from '../client'
import {
  categories,
  collectionProducts,
  collections,
  media,
  productMedia,
  productVariants,
  products,
} from '../schema'
import type { Storage } from '../../lib/storage'
import { uploadImage } from '../../modules/media/service'

interface KushalsManifest {
  collections: Array<{ slug: string; title: string }>
  categories: Array<{ slug: string; name: string; collectionSlug: string }>
  products: Array<{
    slug: string
    name: string
    categorySlug: string
    collectionSlug: string
    pricePaise: number
    sku: string
    weightG: number | null
    material: string
    description: string
    imageFile: string
  }>
}

const KUSHALS_DIR = path.resolve(process.cwd(), 'seed-assets/kushals')
const KUSHALS_MEDIA_DIR = path.join(KUSHALS_DIR, 'media')

/**
 * One-off import of the supplier catalogue (extracted by scripts/extract-kushals.py into seed-assets/kushals, which is
 * not in git). Adds collections, categories and products that do not exist yet; safe to run again.
 * Nothing is starred as featured: the owner picks those in the admin.
 */
export async function importKushalsCatalogue(db: Executor, storage: Storage) {
  const manifestPath = path.join(KUSHALS_DIR, 'catalogue.json')
  const raw = await fs.readFile(manifestPath, 'utf-8')
  const manifest = JSON.parse(raw) as KushalsManifest

  console.log(`Importing Kushals catalogue: ${manifest.collections.length} collections, ${manifest.categories.length} categories, ${manifest.products.length} products...`)

  // 1. Upsert collections
  const colIds = new Map<string, string>()
  for (let i = 0; i < manifest.collections.length; i++) {
    const c = manifest.collections[i]!
    const [existing] = await db.select({ id: collections.id }).from(collections).where(eq(collections.slug, c.slug)).limit(1)
    if (existing) {
      colIds.set(c.slug, existing.id)
    } else {
      const [row] = await db
        .insert(collections)
        .values({
          slug: c.slug,
          title: c.title,
          description: `${c.title} — handcrafted fashion jewellery.`,
          type: 'manual',
          filterable: true,
          status: 'active',
          sortOrder: i,
        })
        .returning({ id: collections.id })
      colIds.set(c.slug, row!.id)
    }
  }

  // 2. Upsert categories
  const catIds = new Map<string, string>()
  for (let i = 0; i < manifest.categories.length; i++) {
    const c = manifest.categories[i]!
    const [existing] = await db.select({ id: categories.id }).from(categories).where(eq(categories.slug, c.slug)).limit(1)
    if (existing) {
      catIds.set(c.slug, existing.id)
    } else {
      const [row] = await db
        .insert(categories)
        .values({
          slug: c.slug,
          name: c.name,
          description: `${c.name} collection`,
          status: 'active',
          sortOrder: i,
        })
        .returning({ id: categories.id })
      catIds.set(c.slug, row!.id)
    }
  }

  // 3. Seed products in batches of 50
  const existingSlugs = new Set(
    (await db.select({ slug: products.slug }).from(products)).map((r) => r.slug),
  )

  const BATCH_SIZE = 50
  let inserted = 0

  for (let i = 0; i < manifest.products.length; i += BATCH_SIZE) {
    const batch = manifest.products.slice(i, i + BATCH_SIZE).filter((p) => !existingSlugs.has(p.slug))
    if (batch.length === 0) continue

    // Upload images concurrently within batch
    const mediaIds = await Promise.all(
      batch.map(async (p) => {
        const [existingMedia] = await db
          .select({ id: media.id })
          .from(media)
          .where(eq(media.filename, p.imageFile))
          .limit(1)
        if (existingMedia) return existingMedia.id
        const buf = await fs.readFile(path.join(KUSHALS_MEDIA_DIR, p.imageFile))
        const row = await uploadImage(db, storage, { buffer: buf, filename: p.imageFile }, null)
        return row.id
      }),
    )

    const prodRows = await db
      .insert(products)
      .values(
        batch.map((p, idx) => ({
          slug: p.slug,
          name: p.name,
          categoryId: catIds.get(p.categorySlug)!,
          description: p.description,
          material: p.material,
          status: 'active' as const,
          sortOrder: i + idx,
          attributes: (p.material ? { material: [p.material] } : {}) as Record<string, string[]>,
        })),
      )
      .returning({ id: products.id, slug: products.slug })

    await db.insert(productVariants).values(
      prodRows.map((pr, idx) => ({
        productId: pr.id,
        label: 'Standard',
        sku: batch[idx]!.sku,
        pricePaise: batch[idx]!.pricePaise,
        weightG: batch[idx]!.weightG,
        sortOrder: 0,
      })),
    )

    await db.insert(productMedia).values(
      prodRows.map((pr, idx) => ({
        productId: pr.id,
        mediaId: mediaIds[idx]!,
        alt: batch[idx]!.name,
        role: 'studio' as const,
        sortOrder: 0,
      })),
    )

    await db
      .insert(collectionProducts)
      .values(
        prodRows.map((pr, idx) => ({
          collectionId: colIds.get(batch[idx]!.collectionSlug)!,
          productId: pr.id,
          sortOrder: i + idx,
        })),
      )
      .onConflictDoNothing()

    inserted += prodRows.length
    if (inserted % 500 === 0 || i + BATCH_SIZE >= manifest.products.length) {
      console.log(`Imported ${inserted} / ${manifest.products.length} products...`)
    }
  }

  // Earlier imports wrote descriptions that were cut-off spec fragments ("Design No · 1234 · Base Metal · …").
  // Replace only those machine-written ones; a description the owner edited never starts that way.
  const specs = new Map(manifest.products.map((p) => [p.slug, p.description]))
  let refreshed = 0
  for (const slug of existingSlugs) {
    const description = specs.get(slug)
    if (description === undefined) continue
    const done = await db.update(products).set({ description }).where(and(eq(products.slug, slug), like(products.description, 'Design No · %'))).returning({ id: products.id })
    refreshed += done.length
  }
  if (refreshed) console.log(`Rewrote ${refreshed} cut-off descriptions.`)

  console.log('Kushals catalogue import complete.')
}
