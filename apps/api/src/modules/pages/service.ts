import { asc, desc, eq } from 'drizzle-orm'
import type { z } from 'zod'
import { blockEnvelope, pageInput, validateBlocks, type Block } from '@volta/shared'
import type { Executor } from '../../db/client'
type PageInput = z.infer<typeof pageInput>
import { pageVersions, pages } from '../../db/schema'
import { resolveBlocks } from '../../lib/resolve-blocks'
import { HttpError, badRequest, notFound, rethrowUnique } from '../../lib/http'
import type { Storage } from '../../lib/storage'

function assertReservedTemplate(slug: string, template: string) {
  if (slug === 'home' && template !== 'home') throw badRequest('The "home" page must use the "home" template')
  if (slug === 'collections' && template !== 'collection') {
    throw badRequest('The "collections" page must use the "collection" template')
  }
}

export async function listPages(db: Executor) {
  return db.select().from(pages).orderBy(asc(pages.slug))
}

export async function getPage(db: Executor, id: string) {
  const [page] = await db.select().from(pages).where(eq(pages.id, id)).limit(1)
  if (!page) throw notFound('Page')

  const versions = await db
    .select({
      id: pageVersions.id,
      number: pageVersions.number,
      title: pageVersions.title,
      note: pageVersions.note,
      createdBy: pageVersions.createdBy,
      createdAt: pageVersions.createdAt,
    })
    .from(pageVersions)
    .where(eq(pageVersions.pageId, id))
    .orderBy(desc(pageVersions.number))

  let hasUnpublishedChanges = !page.publishedVersionId
  if (page.publishedVersionId) {
    const [pub] = await db
      .select({ blocks: pageVersions.blocks, title: pageVersions.title, seo: pageVersions.seo })
      .from(pageVersions)
      .where(eq(pageVersions.id, page.publishedVersionId))
      .limit(1)
    if (
      !pub ||
      JSON.stringify(pub.blocks) !== JSON.stringify(page.draftBlocks) ||
      pub.title !== page.title ||
      JSON.stringify(pub.seo) !== JSON.stringify(page.seo)
    ) {
      hasUnpublishedChanges = true
    }
  }

  return { ...page, hasUnpublishedChanges, versions }
}

export async function createPage(db: Executor, input: PageInput) {
  assertReservedTemplate(input.slug, input.template)
  try {
    const [row] = await db
      .insert(pages)
      .values({ slug: input.slug, title: input.title, template: input.template, seo: input.seo, draftBlocks: [] })
      .returning()
    return row!
  } catch (e) {
    rethrowUnique(e, 'slug', 'A page with this slug already exists')
  }
}

export async function updatePageMeta(db: Executor, id: string, input: PageInput) {
  await getPage(db, id)
  assertReservedTemplate(input.slug, input.template)
  try {
    const [row] = await db
      .update(pages)
      .set({ slug: input.slug, title: input.title, template: input.template, seo: input.seo, updatedAt: new Date() })
      .where(eq(pages.id, id))
      .returning()
    return row!
  } catch (e) {
    rethrowUnique(e, 'slug', 'A page with this slug already exists')
  }
}

export async function saveDraft(db: Executor, id: string, blocks: unknown[]) {
  await getPage(db, id)
  const parsed = blocks.map((b) => blockEnvelope.parse(b)) as Block[]
  const [row] = await db
    .update(pages)
    .set({ draftBlocks: parsed, updatedAt: new Date() })
    .where(eq(pages.id, id))
    .returning()
  return row!
}

export async function publishPage(db: Executor, id: string, userId: string, note = '') {
  const page = await getPage(db, id)
  const issues = validateBlocks(page.draftBlocks, page.template)
  if (issues.length) {
    throw new HttpError(422, 'validation_error', 'Some blocks have validation issues', {
      issues: issues.map((i) => `${i.blockId}:${i.path}: ${i.message}`).join('; '),
    })
  }

  return db.transaction(async (tx) => {
    const [latest] = await tx
      .select({ number: pageVersions.number })
      .from(pageVersions)
      .where(eq(pageVersions.pageId, id))
      .orderBy(desc(pageVersions.number))
      .limit(1)
    const nextNumber = (latest?.number ?? 0) + 1
    const [ver] = await tx
      .insert(pageVersions)
      .values({
        pageId: id,
        number: nextNumber,
        blocks: page.draftBlocks,
        seo: page.seo,
        title: page.title,
        note,
        createdBy: userId,
      })
      .returning()
    await tx
      .update(pages)
      .set({ publishedVersionId: ver!.id, updatedAt: new Date() })
      .where(eq(pages.id, id))
    return ver!
  })
}

export async function unpublishPage(db: Executor, id: string) {
  await getPage(db, id)
  const [row] = await db
    .update(pages)
    .set({ publishedVersionId: null, updatedAt: new Date() })
    .where(eq(pages.id, id))
    .returning()
  return row!
}

export async function restoreVersion(db: Executor, id: string, versionNumber: number) {
  await getPage(db, id)
  const [ver] = await db
    .select()
    .from(pageVersions)
    .where(eq(pageVersions.pageId, id))
    .then((rows) => rows.filter((r) => r.number === versionNumber))
  if (!ver) throw notFound('Page version')
  const [row] = await db
    .update(pages)
    .set({ draftBlocks: ver.blocks, title: ver.title, seo: ver.seo, updatedAt: new Date() })
    .where(eq(pages.id, id))
    .returning()
  return row!
}

export async function deletePage(db: Executor, id: string) {
  const page = await getPage(db, id)
  if (page.slug === 'home' || page.slug === 'collections') {
    throw badRequest(`Cannot delete reserved page "${page.slug}"`)
  }
  await db.delete(pages).where(eq(pages.id, id))
}

export async function previewBlocks(db: Executor, storage: Storage, rawBlocks: unknown[]) {
  const results = []
  for (const raw of rawBlocks) {
    const env = blockEnvelope.safeParse(raw)
    if (!env.success) {
      results.push({ id: 'invalid', type: 'unknown', props: {}, error: 'Invalid block envelope' })
      continue
    }
    const block = env.data as Block
    try {
      const [resolved] = await resolveBlocks(db, storage, [block], { includeInvisible: true })
      results.push(resolved)
    } catch (e) {
      results.push({ id: block.id, type: block.type, props: block.props, error: e instanceof Error ? e.message : 'Preview error' })
    }
  }
  return results
}
