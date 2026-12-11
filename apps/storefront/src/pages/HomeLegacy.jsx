import Hero from '../components/Hero.jsx'
import Marquee from '../components/Marquee.jsx'
import Categories from '../components/Categories.jsx'
import BestSellers from '../components/BestSellers.jsx'
import SacredIdols from '../components/SacredIdols.jsx'
import Trending from '../components/Trending.jsx'
import OurWorks from '../components/OurWorks.jsx'
import Craftsmanship from '../components/Craftsmanship.jsx'
import Testimonials from '../components/Testimonials.jsx'
import GiftNewsletter from '../components/GiftNewsletter.jsx'

export default function Home() {
  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <Hero />
      <Marquee />
      <Categories />
      <BestSellers />
      <SacredIdols />
      <Trending />
      <OurWorks />
      <Craftsmanship />
      <Testimonials />
      <GiftNewsletter />
    </main>
  )
}
