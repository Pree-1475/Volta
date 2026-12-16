import { eq } from 'drizzle-orm'
import { validateBlocks, type Block, type PageTemplate } from '@volta/shared'
import type { Executor } from '../client'
import { pages, pageVersions } from '../schema'
import type { Storage } from '../../lib/storage'
import { ensureMedia } from './media'

interface Ctx { db: Executor; storage: Storage; prodIds: Map<string, string>; ownerId: string | null }

const block = (id: string, type: string, props: Record<string, unknown>): Block => ({ id, type, visible: true, props })

async function homeBlocks({ db, storage, prodIds }: Ctx): Promise<Block[]> {
  const img = async (file: string, alt: string) => ({ mediaId: await ensureMedia(db, storage, file, alt), alt })
  const heroImages = async (set: string, alt: string) => Promise.all([1, 2, 3].map((n) => img(`hero/${set}-${n}.jpg`, `${alt}, image ${n}`)))
  const idol = (slug: string) => prodIds.get(slug)!

  return [
    block('hero', 'hero_panels', {
      intervalMs: 5500,
      panels: [
        { title: 'Rings', link: '/collections/rings', images: await heroImages('rings', 'Gold plated rings'), objectPosition: '50% 40%' },
        { title: 'Necklaces', link: '/collections/necklaces', images: await heroImages('necklaces', 'Gold plated necklaces'), objectPosition: '50% 40%' },
      ],
    }),
    block('categories', 'category_grid', {
      eyebrow: 'Shop by Category',
      heading: 'Explore Our Collections',
      items: [
        { label: 'Rings', link: '/collections/rings', image: await img('categories/rings.jpg', 'Rings') },
        { label: 'Necklaces', link: '/collections/necklaces', image: await img('categories/necklaces.jpg', 'Necklaces') },
        { label: 'Bracelets', link: '/collections/bracelets', image: await img('showcase/studio-bracelet.jpg', 'Bracelets') },
        { label: 'Silver God Idols', link: '/collections/silver-god-idols', image: await img('categories/silver-god-idols.jpg', 'Silver God Idols') },
      ],
    }),
    block('best-sellers', 'product_carousel', {
      heading: 'Best Sellers',
      linkLabel: 'Browse Collection',
      link: '/collections/best-sellers',
      sourceType: 'collection',
      collectionSlug: 'best-sellers',
      limit: 12,
    }),
    block('trust', 'trust_bar', {}),
    block('idols', 'idols_feature', {
      title: 'Silver God Idols',
      moreLabel: 'EXPLORE MORE',
      moreLink: '/collections/silver-god-idols',
      kicker: 'SACRED SILVER COLLECTION',
      specLine: 'Handcrafted 999 Hallmarked Silver',
      featuredProductId: idol('ganesha-silver-idol'),
      featuredImage: await img('idols/featured.jpg', 'Ornate silver shrine with a Ganesha idol'),
      contactShadow: false,
      imageFit: 'cover',
      items: await Promise.all(
        (['lakshmi-silver-idol', 'krishna-silver-idol', 'balaji-silver-idol', 'shiva-silver-idol'] as const).map(async (slug, i) => ({
          productId: idol(slug),
          studioImage: await img(`idols/arch-${i + 1}.jpg`, slug.split('-')[0]!),
          closeUpImage: await img(`idols/arch-${i + 1}-detail.jpg`, `${slug.split('-')[0]} close-up`),
        })),
      ),
    }),
    block('showcase', 'collection_showcase', {
      collections: [
        {
          label: 'COLLECTION',
          heading: 'OUR COLLECTION',
          exploreLabel: 'EXPLORE COLLECTION',
          exploreLink: '/collections',
          switcherImage: { mediaId: null, alt: '' },
          collectionSlug: 'signature',
          tabCategorySlugs: ['rings', 'necklaces', 'bracelets'],
        },
      ],
    }),
    block('newsletter', 'newsletter', {
      eyebrow: 'THE VESENTI LIST',
      title: 'Be the first to open what’s new',
      text: 'New arrivals and silver idol collections, delivered to your inbox.',
      buttonLabel: 'SUBSCRIBE',
      successMessage: 'Thank you. We’ll be in touch.',
    }),
  ]
}

async function collectionsBlocks({ db, storage }: Ctx): Promise<Block[]> {
  const img = async (file: string, alt: string) => ({ mediaId: await ensureMedia(db, storage, file, alt), alt })
  return [
    block('banner', 'listing_hero', {
      title: 'vesenti',
      image: await img('showcase/switcher-women.jpg', 'Woman wearing Vesenti 18K gold-plated jewelry'),
      quickLinks: [
        { label: 'Rings', description: 'Sculpted 18K gold-plated bands & solitaires', categorySlug: 'rings' },
        { label: 'Necklaces', description: 'Layered chains, chokers & pendants', categorySlug: 'necklaces' },
        { label: 'Bracelets', description: 'Fine links, cuffs & tennis bracelets', categorySlug: 'bracelets' },
        { label: 'Silver Idols', description: 'BIS hallmarked 999 & 925 silver deities', categorySlug: 'silver-god-idols' },
        { label: 'All Jewelry', description: 'Explore the complete Vesenti collection', categorySlug: 'all' },
      ],
    }),
    block('grid', 'product_listing', {
      tiles: [
        { afterIndex: 4, title: 'Classic', italic: 'Collection', body: 'Sculpted 18K gold-plated silhouettes designed to layer effortlessly from morning to evening.', image: await img('showcase/onmodel-women-1.jpg', 'Model wearing classic gold-plated jewelry'), link: '/collections/rings' },
        { afterIndex: 10, title: 'Handcrafted', italic: 'Glow', body: 'Skin-friendly, anti-tarnish finishes crafted for everyday comfort and lasting shine.', image: await img('showcase/onmodel-women-2.jpg', 'Warm gold-plated jewelry worn on skin'), link: '/collections/necklaces' },
        { afterIndex: 16, title: 'Pure Silver', italic: 'Devotion', body: 'Hand-finished by temple artisans in BIS hallmarked 999 and 925 silver for your sacred space.', image: await img('idols/featured.jpg', 'Handcrafted pure silver god idol'), link: '/collections/silver-god-idols' },
      ],
    }),
    block('story', 'collection_story', {
      headingSuffix: 'Handcrafted Elegance in 18K Gold & Pure Silver',
      fallback:
        'Discover Vesenti’s collection of 18K gold-plated rings, layered necklaces and delicate bracelets alongside BIS hallmarked 999 and 925 pure silver god idols. Each piece is finished with a skin-friendly, anti-tarnish coat built to keep its warmth and lustre through daily wear.\n\nWhether you are styling effortless minimal layers for work, choosing a statement piece for festive evenings, or selecting a sacred silver idol for your home altar, every Vesenti design is crafted in India with care.',
    }),
  ]
}

const placeholder = (heading: string) => [block('intro', 'rich_text', { heading, content: 'Placeholder: replace this with your own text, then publish the page.', align: 'left' })]

/** Creates the home and collections pages (published) and about/contact (unpublished placeholders). */
export async function seedPages(ctx: Ctx) {
  const seeds: Array<{ slug: string; title: string; template: PageTemplate; description: string; blocks: Block[]; publish: boolean }> = [
    { slug: 'home', title: 'Vesenti — Gold Plated Jewelry & Silver God Idols', template: 'home', description: 'Vesenti: 18K gold plated rings, bracelets and necklaces for every day, and handcrafted pure silver god idols.', blocks: await homeBlocks(ctx), publish: true },
    { slug: 'collections', title: 'Collections', template: 'collection', description: 'Browse Vesenti’s 18K gold-plated jewellery and hallmarked pure silver god idols.', blocks: await collectionsBlocks(ctx), publish: true },
    { slug: 'about', title: 'About Vesenti', template: 'content', description: '', blocks: placeholder('About Vesenti'), publish: false },
    { slug: 'contact', title: 'Contact Us', template: 'content', description: '', blocks: placeholder('Contact Vesenti'), publish: false },
  ]

  for (const s of seeds) {
    // Content that the admin could not publish would be a broken starting point, so fail loudly here.
    const issues = validateBlocks(s.blocks, s.template)
    if (issues.length) throw new Error(`Seed page "${s.slug}" is invalid:\n${issues.map((i) => `  ${i.blockId} ${i.path}: ${i.message}`).join('\n')}`)

    const { db, ownerId } = ctx
    const [existing] = await db.select({ id: pages.id }).from(pages).where(eq(pages.slug, s.slug)).limit(1)
    if (existing) continue

    const seo = { title: s.slug === 'home' ? s.title : '', description: s.description, imageId: null }
    const [page] = await db.insert(pages).values({ slug: s.slug, title: s.title, template: s.template, seo, draftBlocks: s.blocks }).returning({ id: pages.id })
    if (!s.publish) continue
    const [version] = await db
      .insert(pageVersions)
      .values({ pageId: page!.id, number: 1, blocks: s.blocks, seo, title: s.title, note: 'Initial content', createdBy: ownerId })
      .returning({ id: pageVersions.id })
    await db.update(pages).set({ publishedVersionId: version!.id }).where(eq(pages.id, page!.id))
  }
}
