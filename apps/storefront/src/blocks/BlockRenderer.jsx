import { apiFetch } from '../api/client'
import { useSite } from '../api/SiteContext'
import ErrorBoundary from '../components/ErrorBoundary'
import BestSellers from '../components/home/best-sellers/BestSellers'
import CollectionShowcase from '../components/home/collection-showcase/CollectionShowcase'
import Hero from '../components/home/hero/Hero'
import IdolsSection from '../components/home/silver-idols/IdolsSection'
import JewelleryBox from '../components/home/jewellery-box/JewelleryBox'
import ShopByCategory from '../components/home/shop-by-category/ShopByCategory'
import TrustBar from '../components/home/trust-bar/TrustBar'
import { toCard } from '../lib/toCard'
import { FaqBlock, ImageBannerBlock, ImageTextSplitBlock, ReviewsBlock, RichTextBlock, SpacerBlock } from './ContentBlocks'
import CollectionStory from './listing/CollectionStory'
import ListingHero from './listing/ListingHero'
import ProductListing from './listing/ProductListing'
import './blocks.css'

/*
 * Each block arrives as { id, type, props, data }. `props` are the fields the editor filled in (images already
 * resolved); `data` is live catalogue data the API attached. The functions below hand them to the section
 * components in the shape those components expect. Prop names match packages/shared/src/blocks.
 */

function HeroBlock({ props }) {
  const panels = props.panels.map((p, i) => ({
    id: `panel-${i}`,
    index: String(i + 1).padStart(2, '0'),
    title: p.title,
    href: p.link,
    objectPosition: p.objectPosition,
    media: { type: 'images', intervalMs: props.intervalMs, images: p.images.filter(Boolean) },
  }))
  return <div style={{ '--hero-panels': panels.length }}><Hero panels={panels} /></div>
}

function CategoryGridBlock({ props, data }) {
  const cards = data?.items ?? props.items // the owner's Featured categories, or the cards built by hand
  const categories = cards.map((it) => ({ slug: it.label, label: it.label, href: it.link, image: it.image }))
  if (!categories.length) return null
  return <ShopByCategory eyebrow={props.eyebrow} heading={props.heading} categories={categories} />
}

const ProductCarouselBlock = ({ props, data }) => (
  <BestSellers title={props.heading} linkLabel={props.linkLabel} linkHref={props.link} products={data.products.map(toCard)} />
)

function TrustBarBlock() {
  const { site } = useSite()
  return <TrustBar items={(site?.trust?.items || []).map((it, i) => ({ id: i, ...it }))} />
}

function IdolsBlock({ props, data }) {
  if (!data.featured) return null
  const p = data.featured
  const featured = { id: p.id, kicker: props.kicker, name: p.name, href: p.href, price: p.price, specLine: props.specLine, image: props.featuredImage, studioImage: p.image }
  const idols = props.items
    .map((it, i) => ({ item: it, product: data.items[i] }))
    .filter(({ product }) => product)
    .map(({ item, product }) => ({
      id: product.id, name: product.name, href: product.href, price: product.price,
      spec: product.attributes?.material?.[0] || '',
      studioImage: item.studioImage, closeUpImage: item.closeUpImage || undefined,
    }))
  return <IdolsSection title={props.title} moreLabel={props.moreLabel} allHref={props.moreLink} featured={featured} idols={idols} contactShadow={props.contactShadow} imageFit={props.imageFit} />
}

function CollectionShowcaseBlock({ props, data }) {
  const collections = props.collections.map((c, i) => {
    const { products, tabs } = data.collections[i]
    return {
      id: c.collectionSlug, label: c.label, heading: c.heading, exploreLabel: c.exploreLabel, exploreHref: c.exploreLink,
      switcherImage: c.switcherImage || undefined,
      filters: [{ id: 'all', label: 'ALL' }, ...tabs.map((t) => ({ id: t.slug, label: t.label.toUpperCase() }))],
      products: products.map((p) => ({ id: p.id, name: p.name, href: p.href, category: p.category.slug, price: p.price, priceFrom: p.priceFrom, studioImage: p.image, onModelImage: p.onModelImage || undefined })),
    }
  })
  return <CollectionShowcase collections={collections} />
}

const subscribe = (email) => apiFetch('/subscribe', { method: 'POST', body: JSON.stringify({ email }) })
const NewsletterBlock = ({ props }) => <JewelleryBox {...props} onSubscribe={subscribe} />

const BLOCKS = {
  hero_panels: HeroBlock,
  category_grid: CategoryGridBlock,
  product_carousel: ProductCarouselBlock,
  trust_bar: TrustBarBlock,
  idols_feature: IdolsBlock,
  collection_showcase: CollectionShowcaseBlock,
  newsletter: NewsletterBlock,
  rich_text: RichTextBlock,
  image_banner: ImageBannerBlock,
  image_text_split: ImageTextSplitBlock,
  faq: FaqBlock,
  reviews: ReviewsBlock,
  spacer: SpacerBlock,
  listing_hero: ListingHero,
  product_listing: ProductListing,
  collection_story: CollectionStory,
}

/** Draws a page's blocks. A block that fails (bad data, unknown type) is skipped so one mistake cannot blank the page. */
export function BlockRenderer({ blocks = [], preview = false }) {
  return blocks.map((block) => {
    if (block.error) return preview ? <div key={block.id} className="cms-block-error" role="alert">“{block.type}” is incomplete: {block.error}</div> : null
    const Block = BLOCKS[block.type]
    if (!Block) return null
    const fallback = preview ? <div className="cms-block-error" role="alert">“{block.type}” could not be shown. Check its fields.</div> : null
    return <ErrorBoundary key={block.id} label={`Block "${block.type}"`} fallback={fallback}><Block props={block.props} data={block.data} /></ErrorBoundary>
  })
}
