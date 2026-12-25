import { and, count, desc, eq, exists, isNotNull, isNull, lte, notExists, sql } from 'drizzle-orm'
import type { Executor } from '../../db/client'
import { PLACEHOLDER_CONTACT, siteSettings } from '@volta/shared'
import { auditLog, categories, collections, globals, orders, pageVersions, pages, productMedia, productVariants, products, reviews } from '../../db/schema'

export async function getDashboard(db: Executor) {
  const [
    [{ draftProducts }],
    [{ draftCategories }],
    [{ draftCollections }],
    [{ pendingReviews }],
    [{ lowStock }],
    [{ productsWithoutPhotos }],
    allPages,
    recentAudit,
    [settingsRow],
    liveProducts,
    [{ pendingVerificationOrders }],
  ] = await Promise.all([
    db.select({ draftProducts: count() }).from(products).where(eq(products.status, 'draft')),
    db.select({ draftCategories: count() }).from(categories).where(eq(categories.status, 'draft')),
    db.select({ draftCollections: count() }).from(collections).where(eq(collections.status, 'draft')),
    db.select({ pendingReviews: count() }).from(reviews).where(eq(reviews.status, 'pending')),
    db
      .select({ lowStock: count() })
      .from(productVariants)
      .where(and(isNotNull(productVariants.stockQty), lte(productVariants.stockQty, 3))),
    db.select({ productsWithoutPhotos: count() }).from(products).where(notExists(db.select({ one: sql`1` }).from(productMedia).where(eq(productMedia.productId, products.id)))),
    db.select().from(pages),
    db.select().from(auditLog).orderBy(desc(auditLog.createdAt)).limit(10),
    db.select({ published: globals.published }).from(globals).where(eq(globals.key, 'settings')).limit(1),
    db.select({ n: count() }).from(products).where(and(eq(products.status, 'active'), exists(db.select({ one: sql`1` }).from(productMedia).where(eq(productMedia.productId, products.id))))),
    db.select({ pendingVerificationOrders: count() }).from(orders).where(eq(orders.status, 'payment_submitted')),
  ])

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

  const parsedSettings = siteSettings.parse(settingsRow?.published ?? {})
  const { contact, payments } = parsedSettings
  const stillPlaceholder = (Object.keys(PLACEHOLDER_CONTACT) as Array<keyof typeof PLACEHOLDER_CONTACT>).some((k) => contact[k] === PLACEHOLDER_CONTACT[k])
  const published = (slug: string) => allPages.some((p) => p.slug === slug && p.publishedVersionId)

  return {
    /** "Before you launch": things the shop still needs from the owner. Each links to the screen that fixes it. */
    checklist: [
      { id: 'contact', label: 'Replace the placeholder phone, WhatsApp number and email', done: !stillPlaceholder && contact.whatsapp !== '', to: '/site' },
      { id: 'upi', label: 'Add your UPI ID for dynamic QR checkout', done: Boolean(payments.upiId), to: '/site' },
      { id: 'about', label: 'Write and publish the About page', done: published('about'), to: '/pages' },
      { id: 'contact-page', label: 'Write and publish the Contact page', done: published('contact'), to: '/pages' },
      { id: 'products', label: 'Have at least one live product with a photo', done: Number(liveProducts[0]?.n ?? 0) > 0, to: '/products' },
    ],
    counts: {
      drafts: Number(draftProducts) + Number(draftCategories) + Number(draftCollections) + unpublishedPages,
      productsWithoutPhotos: Number(productsWithoutPhotos),
      lowStock: Number(lowStock),
      pendingReviews: Number(pendingReviews),
      pendingVerificationOrders: Number(pendingVerificationOrders),
      unpublishedPageChanges,
    },
    recentAudit,
  }
}
