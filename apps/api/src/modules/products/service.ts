import { and, asc, count, eq, ilike, inArray, or, type SQL } from 'drizzle-orm'
import type { z } from 'zod'
import { productInput, toPaise, toRupees } from '@volta/shared'
import type { Executor } from '../../db/client'
type ProductInput = z.infer<typeof productInput>
import { categories, collectionProducts, productMedia, productVariants, products } from '../../db/schema'
import { badRequest, notFound, rethrowUnique } from '../../lib/http'
import { likePattern } from '../../lib/sql'
import { csvCell, parseCsv, unescapeCell } from './csv'

export async function listProducts(
  db: Executor,
  opts: { q?: string; ids?: string[]; category?: string; status?: 'draft' | 'active' | 'archived'; featured?: boolean; limit: number; offset: number },
) {
  const conds: SQL[] = []
  if (opts.status) conds.push(eq(products.status, opts.status))
  if (opts.ids) conds.push(inArray(products.id, opts.ids))
  if (opts.category) conds.push(eq(products.categoryId, opts.category))
  if (opts.featured !== undefined) conds.push(eq(products.featured, opts.featured))
  if (opts.q) {
    const pattern = likePattern(opts.q)
    conds.push(or(ilike(products.name, pattern), ilike(products.slug, pattern))!)
  }
  const where = conds.length ? and(...conds) : undefined

  const [rows, [{ total }]] = await Promise.all([
    db.select().from(products).where(where).orderBy(asc(products.sortOrder), asc(products.name)).limit(opts.limit).offset(opts.offset),
    db.select({ total: count() }).from(products).where(where),
  ])

  const ids = rows.map((r) => r.id)
  const [variants, mediaRows, cats] = ids.length
    ? await Promise.all([
        db.select().from(productVariants).where(inArray(productVariants.productId, ids)).orderBy(asc(productVariants.sortOrder)),
        db.select().from(productMedia).where(inArray(productMedia.productId, ids)).orderBy(asc(productMedia.sortOrder)),
        db.select({ id: categories.id, name: categories.name, slug: categories.slug }).from(categories),
      ])
    : [[], [], []]

  const catMap = new Map(cats.map((c) => [c.id, c]))
  const items = rows.map((p) => {
    const pVars = variants.filter((v) => v.productId === p.id)
    const minPrice = pVars.length ? Math.min(...pVars.map((v) => v.pricePaise)) : 0
    const pMedia = mediaRows.filter((m) => m.productId === p.id)
    return {
      ...p,
      category: catMap.get(p.categoryId) ?? null,
      price: toRupees(minPrice),
      variantCount: pVars.length,
      mediaCount: pMedia.length,
      primaryMediaId: pMedia[0]?.mediaId ?? null,
    }
  })

  return { items, total: Number(total) }
}

export async function getProduct(db: Executor, id: string) {
  const [row] = await db.select().from(products).where(eq(products.id, id)).limit(1)
  if (!row) throw notFound('Product')

  const [variants, mediaRows, colRows] = await Promise.all([
    db.select().from(productVariants).where(eq(productVariants.productId, id)).orderBy(asc(productVariants.sortOrder)),
    db.select().from(productMedia).where(eq(productMedia.productId, id)).orderBy(asc(productMedia.sortOrder)),
    db.select({ collectionId: collectionProducts.collectionId }).from(collectionProducts).where(eq(collectionProducts.productId, id)),
  ])

  return {
    ...row,
    variants: variants.map((v) => ({
      id: v.id,
      label: v.label,
      sku: v.sku,
      price: toRupees(v.pricePaise),
      compareAt: v.compareAtPaise !== null ? toRupees(v.compareAtPaise) : null,
      weightG: v.weightG,
      heightIn: v.heightIn,
      stockQty: v.stockQty,
      sortOrder: v.sortOrder,
    })),
    media: mediaRows.map((m) => ({ mediaId: m.mediaId, alt: m.alt, role: m.role, sortOrder: m.sortOrder })),
    collectionIds: colRows.map((c) => c.collectionId),
  }
}

async function syncProductRelations(tx: Executor, productId: string, input: ProductInput) {
  await tx.delete(productVariants).where(eq(productVariants.productId, productId))
  if (input.variants.length) {
    await tx.insert(productVariants).values(
      input.variants.map((v, i) => ({
        ...(v.id ? { id: v.id } : {}),
        productId,
        label: v.label,
        sku: v.sku,
        pricePaise: toPaise(v.price),
        compareAtPaise: v.compareAt !== null && v.compareAt !== undefined ? toPaise(v.compareAt) : null,
        weightG: v.weightG ?? null,
        heightIn: v.heightIn ?? null,
        stockQty: v.stockQty ?? null,
        sortOrder: i,
      })),
    )
  }

  await tx.delete(productMedia).where(eq(productMedia.productId, productId))
  if (input.media.length) {
    await tx.insert(productMedia).values(
      input.media.map((m, i) => ({
        productId,
        mediaId: m.mediaId,
        alt: m.alt,
        role: m.role,
        sortOrder: i,
      })),
    )
  }

  await tx.delete(collectionProducts).where(eq(collectionProducts.productId, productId))
  if (input.collectionIds.length) {
    await tx.insert(collectionProducts).values(
      input.collectionIds.map((collectionId, i) => ({ collectionId, productId, sortOrder: i })),
    )
  }
}

export async function createProduct(db: Executor, input: ProductInput) {
  try {
    const id = await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(products)
        .values({
          slug: input.slug,
          name: input.name,
          categoryId: input.categoryId,
          description: input.description,
          material: input.material,
          purity: input.purity ?? null,
          badge: input.badge ?? null,
          featured: input.featured,
          status: input.status,
          sortOrder: input.sortOrder,
          attributes: input.attributes,
          seoTitle: input.seoTitle,
          seoDescription: input.seoDescription,
        })
        .returning({ id: products.id })
      await syncProductRelations(tx, row!.id, input)
      return row!.id
    })
    return getProduct(db, id)
  } catch (e) {
    rethrowUnique(e, 'slug', 'A product with this slug already exists')
  }
}

export async function updateProduct(db: Executor, id: string, input: ProductInput) {
  await getProduct(db, id)
  try {
    await db.transaction(async (tx) => {
      await tx
        .update(products)
        .set({
          slug: input.slug,
          name: input.name,
          categoryId: input.categoryId,
          description: input.description,
          material: input.material,
          purity: input.purity ?? null,
          badge: input.badge ?? null,
          featured: input.featured,
          status: input.status,
          sortOrder: input.sortOrder,
          attributes: input.attributes,
          seoTitle: input.seoTitle,
          seoDescription: input.seoDescription,
          updatedAt: new Date(),
        })
        .where(eq(products.id, id))
      await syncProductRelations(tx, id, input)
    })
    return getProduct(db, id)
  } catch (e) {
    rethrowUnique(e, 'slug', 'A product with this slug already exists')
  }
}

export async function deleteProduct(db: Executor, id: string) {
  await getProduct(db, id)
  await db.delete(products).where(eq(products.id, id))
}

export async function bulkUpdate(db: Executor, ids: string[], change: { status?: 'draft' | 'active' | 'archived'; featured?: boolean }) {
  if (!ids.length) return { updated: 0 }
  const rows = await db.update(products).set({ ...change, updatedAt: new Date() }).where(inArray(products.id, ids)).returning({ id: products.id })
  return { updated: rows.length }
}

export async function exportProductsCsv(db: Executor) {
  const lines = ['slug,name,category_slug,status,price_inr,material']
  for (let offset = 0; ; offset += 200) {
    const { items } = await listProducts(db, { limit: 200, offset })
    for (const p of items) lines.push([p.slug, p.name, p.category?.slug ?? '', p.status, p.price, p.material].map(csvCell).join(','))
    if (items.length < 200) break
  }
  return lines.join('\n')
}

export async function importProductsCsv(db: Executor, csv: string, dryRun: boolean) {
  const lines = parseCsv(csv)
  if (lines.length < 2) throw badRequest('CSV must have a header row and at least one data row')

  const cats = await db.select().from(categories)
  const catBySlug = new Map(cats.map((c) => [c.slug, c.id]))
  const results: Array<{ row: number; slug: string; action: 'create' | 'update' | 'error'; message?: string }> = []

  for (let i = 1; i < lines.length; i++) {
    const [slug, name, categorySlug, statusRaw, priceRaw, material = ''] = lines[i]!.map(unescapeCell)
    if (!slug || !name || !categorySlug) {
      results.push({ row: i + 1, slug: slug ?? '', action: 'error', message: 'Missing slug, name, or category_slug' })
      continue
    }
    const categoryId = catBySlug.get(categorySlug)
    if (!categoryId) {
      results.push({ row: i + 1, slug, action: 'error', message: `Unknown category "${categorySlug}"` })
      continue
    }
    const price = Number(priceRaw)
    if (!Number.isFinite(price) || price <= 0) {
      results.push({ row: i + 1, slug, action: 'error', message: 'Invalid price_inr' })
      continue
    }
    const status = statusRaw === 'active' || statusRaw === 'archived' ? statusRaw : 'draft'
    const [existing] = await db.select({ id: products.id }).from(products).where(eq(products.slug, slug)).limit(1)
    results.push({ row: i + 1, slug, action: existing ? 'update' : 'create' })

    if (!dryRun) {
      if (existing) {
        await db.update(products).set({ name, categoryId, status, material, updatedAt: new Date() }).where(eq(products.id, existing.id))
      } else {
        await db.transaction(async (tx) => {
          const [created] = await tx
            .insert(products)
            .values({ slug, name, categoryId, status, material })
            .returning({ id: products.id })
          await tx.insert(productVariants).values({ productId: created!.id, label: 'Default', pricePaise: toPaise(price), sortOrder: 0 })
        })
      }
    }
  }

  return { dryRun, results }
}
