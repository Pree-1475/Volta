import { useSite } from '../api/SiteContext'
import { apiFetch } from '../api/client'
import Hero from '../components/home/hero/Hero'
import ShopByCategory from '../components/home/shop-by-category/ShopByCategory'
import BestSellers from '../components/home/best-sellers/BestSellers'
import TrustBar from '../components/home/trust-bar/TrustBar'
import IdolsSection from '../components/home/silver-idols/IdolsSection'
import CollectionShowcase from '../components/home/collection-showcase/CollectionShowcase'
import JewelleryBox from '../components/home/jewellery-box/JewelleryBox'
import { RichTextBlock } from './RichTextBlock'
import { ImageBannerBlock, ImageTextSplitBlock, FaqBlock, ReviewsBlock, SpacerBlock } from './ExtraBlocks'
import './blocks.css'

function mapProduct(p) {
  if (!p) return null
  return {
    id: p.id,
    name: p.name,
    href: p.href,
    category: p.category?.slug || '',
    image: p.image,
    images: p.images || [],
    price: p.price,
    compareAtPrice: p.compareAt ?? null,
    badge: p.badge ?? null,
    studioImage: p.image,
    onModelImage: p.onModelImage || p.image,
  }
}

function HeroAdapter({ props }) {
  const panels = (props?.panels || []).map((p) => ({
    id: p.id,
    index: p.index,
    title: p.title,
    href: p.href,
    objectPosition: p.objectPosition || 'center',
    media:
      p.mediaType === 'video'
        ? { type: 'video', poster: p.poster?.src, sources: p.videoSources || [], alt: p.title }
        : { type: 'images', intervalMs: p.intervalMs || 4000, images: (p.images || []).filter(Boolean) },
  }))
  return (
    <div style={{ '--hero-panels': Math.max(1, panels.length) }}>
      <Hero panels={panels} />
    </div>
  )
}

function CategoryGridAdapter({ props }) {
  const { site } = useSite()
  const cats = (site?.categories || []).map((c) => ({
    slug: c.slug,
    label: c.name,
    href: c.href,
    image: c.image || { src: '', alt: c.name },
  }))
  return <ShopByCategory eyebrow={props?.eyebrow} heading={props?.heading} categories={cats} />
}

function ProductCarouselAdapter({ props, data }) {
  const products = (data?.products || []).map(mapProduct).filter(Boolean)
  return <BestSellers title={props?.title} linkLabel={props?.linkLabel} linkHref={props?.linkHref} products={products} />
}

function TrustBarAdapter() {
  const { site } = useSite()
  const items = site?.trust?.items || []
  return <TrustBar items={items} />
}

function IdolsAdapter({ props, data }) {
  const featProd = data?.featured
  const featured = featProd
    ? {
        id: featProd.id,
        kicker: props?.featured?.kicker || '',
        name: featProd.name,
        href: featProd.href,
        price: featProd.price,
        specLine: props?.featured?.specLine || '',
        image: props?.featured?.wideImage || featProd.image,
        studioImage: featProd.image,
      }
    : null

  const idols = (data?.items || [])
    .filter(Boolean)
    .map((p) => ({
      id: p.id,
      name: p.name,
      href: p.href,
      price: p.price,
      spec: '',
      studioImage: p.image,
      closeUpImage: p.images?.[1] || p.image,
    }))

  return (
    <IdolsSection
      title={props?.title}
      moreLabel={props?.moreLabel}
      allHref={props?.allHref}
      featured={featured}
      idols={idols}
    />
  )
}

function CollectionShowcaseAdapter({ props, data }) {
  const cols = (props?.collections || []).map((c, idx) => {
    const prods = (data?.collections?.[idx]?.products || []).map(mapProduct).filter(Boolean)
    const catMap = new Map()
    for (const p of prods) {
      if (p.category && !catMap.has(p.category)) catMap.set(p.category, p.category)
    }
    const filters = [{ id: 'all', label: 'ALL' }, ...[...catMap.keys()].map((k) => ({ id: k, label: k.toUpperCase() }))]
    return {
      id: c.collectionSlug || `col-${idx}`,
      label: c.label,
      heading: c.heading,
      exploreLabel: c.exploreLabel,
      exploreHref: c.exploreHref,
      switcherImage: c.switcherImage,
      filters,
      products: prods,
    }
  })
  return <CollectionShowcase collections={cols} />
}

function NewsletterAdapter({ props }) {
  const handleSubscribe = async (email) => {
    await apiFetch('/subscribe', { method: 'POST', body: JSON.stringify({ email }) })
  }
  return (
    <JewelleryBox
      eyebrow={props?.eyebrow}
      title={props?.title}
      text={props?.text}
      buttonLabel={props?.buttonLabel}
      successMessage={props?.successMessage}
      onSubscribe={handleSubscribe}
    />
  )
}

const BLOCK_MAP = {
  hero_panels: HeroAdapter,
  category_grid: CategoryGridAdapter,
  product_carousel: ProductCarouselAdapter,
  trust_bar: TrustBarAdapter,
  idols_feature: IdolsAdapter,
  collection_showcase: CollectionShowcaseAdapter,
  newsletter: NewsletterAdapter,
  rich_text: RichTextBlock,
  image_banner: ImageBannerBlock,
  image_text_split: ImageTextSplitBlock,
  faq: FaqBlock,
  reviews: ReviewsBlock,
  spacer: SpacerBlock,
}

export function BlockRenderer({ blocks = [] }) {
  return (
    <>
      {blocks.map((block) => {
        if (block.error) {
          return (
            <div key={block.id} style={{ padding: 24, background: '#fff3f3', color: '#900', textAlign: 'center' }}>
              Block preview error ({block.type}): {block.error}
            </div>
          )
        }
        const Comp = BLOCK_MAP[block.type]
        if (!Comp) return null
        return <Comp key={block.id} props={block.props} data={block.data} />
      })}
    </>
  )
}
