import { globalSchemas, siteSettings, type GlobalKey } from '@volta/shared'
import type { Executor } from '../client'
import { globals } from '../schema'

// Copy below is carried over from the original storefront. The claims (free shipping, 30-day returns,
// hallmark) are placeholders until the owner confirms the real policies; see docs/cms/decisions.md.
const content: { [K in GlobalKey]: unknown } = {
  header: {
    wordmark: 'VOLTA',
    searchPlaceholder: 'Search …',
    links: [
      { label: 'Home', link: '/' },
      { label: 'Shop', link: '/collections' },
      { label: 'Silver Idols', link: '/collections/silver-god-idols' },
    ],
  },
  announcement: {
    enabled: true,
    intervalMs: 4000,
    messages: [
      { text: 'Free shipping across India', link: '' },
      { text: 'Anti-tarnish 18K gold plating', link: '' },
      { text: 'Hallmarked pure silver god idols', link: '/collections/silver-god-idols' },
    ],
  },
  trust: {
    items: [
      { icon: 'truck', title: 'Free Shipping', text: 'Across India' },
      { icon: 'return', title: '30-Day Returns', text: 'Easy, hassle-free returns' },
      { icon: 'shield', title: 'Secure Payments', text: 'We keep your payment secure' },
      { icon: 'hallmark', title: 'BIS Hallmarked Silver', text: 'Pure silver god idols' },
    ],
  },
  footer: {
    blurb: 'Gold plated jewelry for every day and pure silver idols for every prayer, handcrafted in India.',
    columns: [
      {
        heading: 'Shop',
        links: [
          { label: 'Rings', link: '/collections/rings' },
          { label: 'Bracelets', link: '/collections/bracelets' },
          { label: 'Necklaces', link: '/collections/necklaces' },
          { label: 'Silver Idols', link: '/collections/silver-god-idols' },
        ],
      },
    ],
    social: [],
    tagline: 'Made with care in India',
    copyright: '© 2026 Volta. All rights reserved.',
  },
}

const settings = {
  brand: { name: 'Volta', tagline: 'Gold Plated Jewelry & Silver God Idols' },
  // Placeholder contact details so the shop works end to end. Replace them in the admin: Site & Globals → Settings.
  contact: { phone: '+91 98765 43210', whatsapp: '919876543210', email: 'hello@volta.example', address: '' },
  commerce: { mode: 'enquiry', enquiryMessage: 'Hi, I’m interested in {product} ({price}).' },
  delivery: {
    mode: 'all',
    etaMinDays: 3,
    etaMaxDays: 5,
    shippingText: 'Free insured shipping across India in 3–5 working days. Easy 30-day returns on unworn pieces.',
  },
  seo: {
    titleSuffix: '— Volta',
    defaultDescription:
      'Volta: 18K gold plated rings, bracelets and necklaces for every day, and handcrafted pure silver god idols.',
  },
}

/** Writes the header, footer, announcement bar, trust items and settings. Existing values are never overwritten. */
export async function seedSite(db: Executor) {
  const rows = [
    ...(Object.keys(content) as GlobalKey[]).map((key) => ({ key, published: globalSchemas[key].parse(content[key]) })),
    { key: 'settings', published: siteSettings.parse(settings) },
  ]
  for (const row of rows) await db.insert(globals).values({ ...row, draft: null }).onConflictDoNothing({ target: globals.key })
}
