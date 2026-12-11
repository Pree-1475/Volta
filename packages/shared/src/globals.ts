import { z } from 'zod'
import { emptyImage, href, imageRef } from './common'
import type { FieldSpec } from './field-spec'

const link = z.object({ label: z.string().trim().min(1).max(60), link: href })

export const headerGlobal = z.object({
  wordmark: z.string().trim().min(1).max(30).default('VOLTA'),
  searchPlaceholder: z.string().trim().max(60).default('Search …'),
  links: z.array(link).max(8).default([]),
})

export const announcementGlobal = z.object({
  enabled: z.boolean().default(true),
  intervalMs: z.number().int().min(2000).max(15000).default(4000),
  messages: z.array(z.object({ text: z.string().trim().min(1).max(140), link: href.default('') })).max(6).default([]),
})

export const trustGlobal = z.object({
  items: z
    .array(z.object({ icon: z.enum(['truck', 'return', 'shield', 'hallmark']), title: z.string().trim().min(1).max(40), text: z.string().trim().max(80).default('') }))
    .max(6)
    .default([]),
})

export const footerGlobal = z.object({
  blurb: z.string().trim().max(300).default(''),
  columns: z.array(z.object({ heading: z.string().trim().min(1).max(40), links: z.array(link).max(10) })).max(4).default([]),
  social: z.array(z.object({ network: z.enum(['instagram', 'facebook', 'pinterest', 'youtube']), url: href })).max(6).default([]),
  tagline: z.string().trim().max(80).default(''),
  copyright: z.string().trim().max(120).default(''),
})

export const globalSchemas = {
  header: headerGlobal,
  announcement: announcementGlobal,
  trust: trustGlobal,
  footer: footerGlobal,
} as const
export type GlobalKey = keyof typeof globalSchemas

const linkFields: FieldSpec[] = [{ key: 'label', label: 'Label', type: 'text' }, { key: 'link', label: 'Link', type: 'link' }]

export const globalDefinitions: Record<GlobalKey, { label: string; description: string; fields: FieldSpec[] }> = {
  header: {
    label: 'Header & navigation',
    description: 'The wordmark and the links under it.',
    fields: [
      { key: 'wordmark', label: 'Wordmark', type: 'text' },
      { key: 'searchPlaceholder', label: 'Search box hint', type: 'text' },
      { key: 'links', label: 'Navigation links', type: 'list', itemLabel: 'Link', max: 8, itemTitleKey: 'label', newItem: () => ({ label: '', link: '/' }), fields: linkFields },
    ],
  },
  announcement: {
    label: 'Announcement bar',
    description: 'The slim bar above the header. Messages rotate.',
    fields: [
      { key: 'enabled', label: 'Show the bar', type: 'bool' },
      { key: 'intervalMs', label: 'Time per message (ms)', type: 'number' },
      { key: 'messages', label: 'Messages', type: 'list', itemLabel: 'Message', max: 6, itemTitleKey: 'text', newItem: () => ({ text: '', link: '' }), fields: [{ key: 'text', label: 'Text', type: 'text' }, { key: 'link', label: 'Link (optional)', type: 'link' }] },
    ],
  },
  trust: {
    label: 'Trust items',
    description: 'Shipping, returns and hallmark promises. Used by the trust bar, the footer and every product page. Only promise what you deliver.',
    fields: [
      {
        key: 'items', label: 'Items', type: 'list', itemLabel: 'Item', max: 6, itemTitleKey: 'title', newItem: () => ({ icon: 'truck', title: '', text: '' }),
        fields: [
          { key: 'icon', label: 'Icon', type: 'select', options: [{ value: 'truck', label: 'Delivery truck' }, { value: 'return', label: 'Returns' }, { value: 'shield', label: 'Shield' }, { value: 'hallmark', label: 'Hallmark badge' }] },
          { key: 'title', label: 'Title', type: 'text' },
          { key: 'text', label: 'Short text', type: 'text' },
        ],
      },
    ],
  },
  footer: {
    label: 'Footer',
    description: 'Footer text, link columns and social links.',
    fields: [
      { key: 'blurb', label: 'About text', type: 'textarea' },
      { key: 'columns', label: 'Link columns', type: 'list', itemLabel: 'Column', max: 4, itemTitleKey: 'heading', newItem: () => ({ heading: '', links: [] }), fields: [{ key: 'heading', label: 'Heading', type: 'text' }, { key: 'links', label: 'Links', type: 'list', itemLabel: 'Link', max: 10, itemTitleKey: 'label', newItem: () => ({ label: '', link: '/' }), fields: linkFields }] },
      { key: 'social', label: 'Social links', type: 'list', itemLabel: 'Link', max: 6, itemTitleKey: 'network', newItem: () => ({ network: 'instagram', url: '' }), fields: [{ key: 'network', label: 'Network', type: 'select', options: ['instagram', 'facebook', 'pinterest', 'youtube'].map((v) => ({ value: v, label: v[0]!.toUpperCase() + v.slice(1) })) }, { key: 'url', label: 'Page URL', type: 'link' }] },
      { key: 'tagline', label: 'Bottom-right line', type: 'text' },
      { key: 'copyright', label: 'Copyright line', type: 'text' },
    ],
  },
}

export const siteSettings = z.object({
  brand: z.object({ name: z.string().trim().min(1).max(40).default('Volta'), tagline: z.string().trim().max(160).default(''), logo: imageRef.default(emptyImage()) }).default({}),
  contact: z.object({ phone: z.string().trim().max(30).default(''), email: z.string().trim().max(120).default(''), whatsapp: z.string().trim().max(20).default(''), address: z.string().trim().max(300).default('') }).default({}),
  commerce: z.object({
    /** "enquiry": product pages show an enquiry button, no cart. "shop": reserved for the checkout phase. */
    mode: z.enum(['enquiry', 'shop']).default('enquiry'),
    enquiryMessage: z.string().trim().max(300).default('Hi, I’m interested in {product} ({price}).'),
  }).default({}),
  delivery: z.object({
    mode: z.enum(['all', 'list']).default('all'),
    etaMinDays: z.number().int().min(1).max(30).default(3),
    etaMaxDays: z.number().int().min(1).max(30).default(5),
    pincodes: z.array(z.string().regex(/^[1-9]\d{5}$/)).max(5000).default([]),
    shippingText: z.string().trim().max(600).default(''),
  }).default({}),
  seo: z.object({ titleSuffix: z.string().trim().max(60).default(' — Volta'), defaultDescription: z.string().trim().max(300).default(''), defaultImage: imageRef.default(emptyImage()) }).default({}),
})
export type SiteSettings = z.infer<typeof siteSettings>

/** The "Business info" form in the admin: everything the storefront reads from settings. Saved immediately (no draft). */
export const settingsDefinition: { label: string; description: string; fields: FieldSpec[] } = {
  label: 'Business info',
  description: 'Your shop name, contact details and delivery promises. Changes go live as soon as you save.',
  fields: [
    {
      key: 'brand', label: 'Shop', type: 'group',
      fields: [
        { key: 'name', label: 'Shop name', type: 'text', hint: 'Shown in the loading screen, footer and browser tab.' },
        { key: 'tagline', label: 'Tagline', type: 'text', hint: 'A short line describing the shop. Used for search engines when no description is set.' },
      ],
    },
    {
      key: 'contact', label: 'Contact details', type: 'group',
      fields: [
        { key: 'phone', label: 'Phone', type: 'text', hint: 'Shown in the header and footer as a tap-to-call link.' },
        { key: 'whatsapp', label: 'WhatsApp number', type: 'text', hint: 'With country code, e.g. 919876543210. Powers every "Enquire on WhatsApp" button; the buttons are hidden while this is empty.' },
        { key: 'email', label: 'Email', type: 'text' },
        { key: 'address', label: 'Address', type: 'textarea', hint: 'Shown in the footer. Leave empty to hide.' },
      ],
    },
    {
      key: 'commerce', label: 'Enquiries', type: 'group',
      fields: [{ key: 'enquiryMessage', label: 'WhatsApp message', type: 'textarea', hint: 'What the customer\'s message starts with. {product} and {price} are filled in automatically.' }],
    },
    {
      key: 'delivery', label: 'Delivery', type: 'group',
      fields: [
        { key: 'etaMinDays', label: 'Fastest delivery (working days)', type: 'number' },
        { key: 'etaMaxDays', label: 'Slowest delivery (working days)', type: 'number' },
        { key: 'shippingText', label: 'Shipping & returns text', type: 'textarea', hint: 'Shown under "Shipping" on every product page.' },
      ],
    },
    {
      key: 'seo', label: 'Search engines', type: 'group',
      fields: [
        { key: 'titleSuffix', label: 'Title ending', type: 'text', hint: 'Added to page titles, e.g. "— Volta".' },
        { key: 'defaultDescription', label: 'Default description', type: 'textarea', hint: 'Used where a page has no description of its own.' },
      ],
    },
  ],
}
