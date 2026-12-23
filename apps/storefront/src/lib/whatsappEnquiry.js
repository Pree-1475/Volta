import { formatPrice } from './formatPrice.js'
import { cartItemSpecs } from './cartHelpers.js'

function productLink(item, origin) {
  if (!item?.href) return ''
  if (/^https?:\/\//i.test(item.href)) return item.href
  const base = String(origin || '').replace(/\/$/, '')
  return `${base}${item.href.startsWith('/') ? '' : '/'}${item.href}`
}

/** One WhatsApp message listing every basket line, its configuration, quantity, price and product link. */
export function buildBasketEnquiryMessage(items = [], { origin = '' } = {}) {
  const rows = (items || []).filter((item) => item && item.name)
  if (!rows.length) return ''

  const blocks = rows.map((item, index) => {
    const lines = [`${index + 1}. ${item.name}`]
    for (const spec of cartItemSpecs(item)) lines.push(`   ${spec}`)
    if (Number.isFinite(item.price) && item.price > 0) lines.push(`   Price: ${formatPrice(item.price)}`)
    lines.push(`   Quantity: ${item.quantity}`)
    const link = productLink(item, origin)
    if (link) lines.push(`   Product Link: ${link}`)
    return lines.join('\n')
  })

  return [
    'Hello, I would like to enquire about the following products:',
    '',
    blocks.join('\n\n'),
    '',
    'Please share the details and availability.',
    '',
    'Thank you.',
  ].join('\n')
}

/** Builds a wa.me link with the message safely URL-encoded. Returns null when either value is missing. */
export function buildWhatsAppUrl(whatsapp, message) {
  const number = String(whatsapp || '').replace(/\D/g, '')
  if (!number || !message) return null
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`
}

/** Consolidated enquiry URL for the basket. Empty baskets never produce a link. */
export function buildBasketEnquiryUrl(items, { whatsapp, origin = '' } = {}) {
  if (!Array.isArray(items) || items.length === 0) return null
  return buildWhatsAppUrl(whatsapp, buildBasketEnquiryMessage(items, { origin }))
}
