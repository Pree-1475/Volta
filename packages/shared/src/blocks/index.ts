import { z } from 'zod'
import { heroPanels } from './hero-panels'
import { categoryGrid, collectionShowcase, idolsFeature, newsletter, productCarousel, trustBar } from './home-sections'
import { collectionStory, faq, imageBanner, imageTextSplit, listingHero, productListing, reviewsBlock, richText, spacer } from './content-blocks'
import type { BlockDefinition, PageTemplate } from './define'

export type { BlockDefinition, PageTemplate } from './define'

/** Every block type the CMS knows. To add one: define it in a file here, add it to this list, add a renderer in the storefront. */
export const blockDefinitions = [
  heroPanels, categoryGrid, productCarousel, trustBar, idolsFeature, collectionShowcase, newsletter,
  richText, imageBanner, imageTextSplit, faq, reviewsBlock, spacer,
  listingHero, productListing, collectionStory,
] as const satisfies readonly BlockDefinition[]

export const blockRegistry: Record<string, BlockDefinition> = Object.fromEntries(blockDefinitions.map((d) => [d.type, d]))
export const blockTypes = blockDefinitions.map((d) => d.type)

/** The stored shape of one block on a page. `props` is checked against the block's schema at publish time. */
export const blockEnvelope = z.object({
  id: z.string().min(1).max(64),
  type: z.string().refine((t) => t in blockRegistry, 'Unknown block type'),
  visible: z.boolean().default(true),
  props: z.record(z.unknown()),
})
export type Block = z.infer<typeof blockEnvelope>

export const blocksArray = z.array(blockEnvelope).max(60)

export interface BlockIssue { blockId: string; path: string; message: string }

/** Validates every block's props strictly (used on publish). Returns all problems, not just the first. */
export function validateBlocks(blocks: Block[], template: PageTemplate): BlockIssue[] {
  const issues: BlockIssue[] = []
  for (const b of blocks) {
    const def = blockRegistry[b.type]
    if (!def) { issues.push({ blockId: b.id, path: '', message: `Unknown block type "${b.type}"` }); continue }
    if (!def.templates.includes(template)) issues.push({ blockId: b.id, path: '', message: `"${def.label}" cannot be used on this kind of page` })
    const r = def.schema.safeParse(b.props)
    if (!r.success) for (const i of r.error.issues) issues.push({ blockId: b.id, path: i.path.join('.'), message: i.message })
  }
  return issues
}

export const newBlockId = () => `b_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-3)}`
