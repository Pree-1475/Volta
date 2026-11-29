import ScrollChain from '../components/layout/ScrollChain.jsx'
import JewelleryBox from '../components/home/jewellery-box/JewelleryBox.jsx'
import Hero from '../components/home/hero/Hero.jsx'
import ShopByCategory from '../components/home/shop-by-category/ShopByCategory.jsx'
import BestSellers from '../components/home/best-sellers/BestSellers.jsx'
import CollectionShowcase from '../components/home/collection-showcase/CollectionShowcase.jsx'
import { collections } from '../data/home/collection-showcase.js'
import FeaturedProducts from '../components/home/featured-products/FeaturedProducts.jsx'
import { getFeaturedProducts } from '../data/home/featured-products.js'
import TrustBar from '../components/home/trust-bar/TrustBar.jsx'
import { trustItems } from '../data/home/trust-bar.js'
import IdolsSection from '../components/home/silver-idols/IdolsSection.jsx'
import { featuredIdol, archIdols, ALL_IDOLS_HREF, CONTACT_SHADOW, ARCH_IMAGE_FIT } from '../data/home/silver-idols.js'
import { heroPanels } from '../data/home/hero.js'
import { categories } from '../data/home/categories.js'
import { placeholderProducts } from '../data/home/placeholder-products.js'
import '../components/ui/ui.css'

// Homepage: Hero, Shop by Category, Best Sellers, Collection Showcase. The previous 10-section homepage is preserved in HomeLegacy.jsx.
export default function Home() {
  return (
    <main id="main" tabIndex={-1} className="outline-none" style={{ background: 'var(--color-surface-page)' }}>
      <ScrollChain />
      <div style={{ position: 'relative' }}>
        <Hero panels={heroPanels} />
      </div>
      <ShopByCategory categories={categories} />
      <BestSellers products={placeholderProducts} />
      <TrustBar items={trustItems} />
      <IdolsSection featured={featuredIdol} idols={archIdols} allHref={ALL_IDOLS_HREF} contactShadow={CONTACT_SHADOW} imageFit={ARCH_IMAGE_FIT} />
      <CollectionShowcase collections={collections} />
      <FeaturedProducts products={getFeaturedProducts()} />
      <JewelleryBox />
    </main>
  )
}
