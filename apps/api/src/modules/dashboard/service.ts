import { and, count, desc, eq, isNotNull, isNull, lte } from 'drizzle-orm'
import type { Executor } from '../../db/client'
import { auditLog, categories, collections, pageVersions, pages, productMedia, productVariants, products, reviews } from '../../db/schema'

export async function getDashboard(db: Executor) {
  const [
    [{ draftProducts }],
    [{ draftCategories }],
    [{ draftCollections }],
    [{ pendingReviews }],
    [{ lowStock }],
    allProducts,
    mediaLinks,
    allPages,
    recentAudit,
  ] = await Promise.all([
    db.select({ draftProducts: count() }).from(products).where(eq(products.status, 'draft')),
    db.select({ draftCategories: count() }).from(categories).where(eq(categories.status, 'draft')),
    db.select({ draftCollections: count() }).from(collections).where(eq(collections.status, 'draft')),
    db.select({ pendingReviews: count() }).from(reviews).where(eq(reviews.status, 'pending')),
    db
      .select({ lowStock: count() })
      .from(productVariants)
      .where(and(isNotNull(productVariants.stockQty), lte(productVariants.stockQty, 3))),
    db.select({ id: products.id }).from(products),
    db.select({ productId: productMedia.productId }).from(productMedia),
    db.select().from(pages),
    db.select().from(auditLog).orderBy(desc(auditLog.createdAt)).limit(10),
  ])

  const withPhotos = new Set(mediaLinks.map((m) => m.productId))
  const productsWithoutPhotos = allProducts.filter((p) => !withPhotos.has(p.id)).length

  let unpublishedPageChanges = 0
  let unpublishedPages = 0
  for (const p of allPages) {
    if (!p.publishedVersionId) {
      unpublishedPages++
    } else {
      const [ver] = await db.select({ blocks: pageVersions.blocks }).from(pageVersions).where(eq(pageVersions.id, p.publishedVersionId)).limit(1)
      if (!ver || JSON.stringify(ver.blocks) !== JSON.stringify(p.draftBlocks)) {
        unpublishedPageChanges++
      }
    }
  }

  return {
    counts: {
      drafts: Number(draftProducts) + Number(draftCategories) + Number(draftCollections) + unpublishedPages,
      productsWithoutPhotos,
      lowStock: Number(lowStock),
      pendingReviews: Number(pendingReviews),
      unpublishedPageChanges,
    },
    recentAudit,
  }
}
