import { Link } from 'react-router-dom'
import { PageHeader } from '../ui/PageHeader'

interface Area { what: string; where: string; to: string }

/** Every part of the shop and the one screen that controls it, so nothing has to be hunted for. */
const SECTIONS: Array<{ title: string; lede: string; areas: Area[] }> = [
  {
    title: 'On every page',
    lede: 'These appear around the whole shop.',
    areas: [
      { what: 'Message bar at the very top', where: 'Site & Globals › Announcement bar', to: '/site' },
      { what: 'Logo text, menu links and search hint', where: 'Site & Globals › Header & navigation', to: '/site' },
      { what: 'Footer: about text, link columns, social links, copyright', where: 'Site & Globals › Footer', to: '/site' },
      { what: 'Free shipping, returns and hallmark promises (trust bar, footer, product pages)', where: 'Site & Globals › Trust items', to: '/site' },
      { what: 'Shop name, phone, WhatsApp number, email, address, delivery days', where: 'Site & Globals › Business info', to: '/site' },
      { what: 'Button names and short messages (404 page, delivery checker, "Clear all"…)', where: 'Site & Globals › Text & labels', to: '/site' },
    ],
  },
  {
    title: 'Pages',
    lede: 'Each page is a stack of sections you can reorder, hide and edit.',
    areas: [
      { what: 'Home page: hero, category tiles, product rows, silver idols, newsletter', where: 'Pages › Home', to: '/pages' },
      { what: 'Shop page: top banner links, product grid, the feature tiles between products (Classic Collection, Handcrafted Glow…) and the closing text', where: 'Pages › Collections page', to: '/pages' },
      { what: 'About, Contact and any new page', where: 'Pages › New Page', to: '/pages' },
    ],
  },
  {
    title: 'Products and browsing',
    lede: 'What people buy and how they find it.',
    areas: [
      { what: 'Product name, price, photos, description, filter values, SEO', where: 'Products', to: '/products' },
      { what: 'Category pictures, size/colour choices, care and certificate text', where: 'Categories', to: '/categories' },
      { what: 'Collections: which products are in them, banner and description', where: 'Collections', to: '/collections' },
      { what: 'Filters in the shop sidebar (Colour, Occasion…)', where: 'Filters, then tick values on each product', to: '/filters' },
      { what: 'Customer reviews shown on the shop', where: 'Reviews', to: '/reviews' },
    ],
  },
  {
    title: 'Behind the scenes',
    lede: 'Housekeeping that keeps the shop running.',
    areas: [
      { what: 'All uploaded photos and their descriptions', where: 'Media', to: '/media' },
      { what: 'Send an old web address to a new one', where: 'Redirects', to: '/redirects' },
      { what: 'People who signed up by email', where: 'Audience', to: '/audience' },
      { what: 'Who can sign in to this admin', where: 'Users', to: '/users' },
      { what: 'Who changed what, and when', where: 'Audit Log', to: '/audit' },
    ],
  },
]

export function Guide() {
  return (
    <div>
      <PageHeader title="Site Guide" lede="Every part of the shop and where to change it." />
      {SECTIONS.map((s) => (
        <section key={s.title} className="adm-card">
          <h2>{s.title}</h2>
          <p className="adm-lede">{s.lede}</p>
          <ul className="adm-guide">
            {s.areas.map((a) => (
              <li key={a.what}>
                <span>{a.what}</span>
                <Link to={a.to} className="adm-btn">{a.where}</Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
