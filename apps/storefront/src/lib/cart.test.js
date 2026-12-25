import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_QUANTITY,
  addCartItem,
  cartItemCount,
  cartItemSpecs,
  cartSubtotal,
  makeCartItemId,
  removeCartItem,
  sanitizeCartItem,
  updateCartItemQuantity,
} from './cartHelpers.js'
import { CART_STORAGE_KEY, CART_VERSION, loadCart, saveCart } from './cartStorage.js'
import {
  RECENT_ORDERS_KEY,
  clearRecentOrders,
  getOrderToken,
  loadRecentOrders,
  removeRecentOrder,
  saveRecentOrder,
} from './orderStorage.js'
import { buildBasketEnquiryMessage, buildBasketEnquiryUrl, buildOrderWhatsAppUrl, buildWhatsAppUrl } from './whatsappEnquiry.js'

const ring = {
  id: 'product-1',
  slug: 'gold-ring',
  name: 'Gold Ring',
  href: '/product/gold-ring',
  image: { src: '/media/gold-ring.webp' },
  price: 2500,
  inStock: true,
}

const necklace = {
  id: 'product-2',
  slug: 'silver-necklace',
  name: 'Silver Necklace',
  href: '/product/silver-necklace',
  image: { src: '/media/silver-necklace.webp' },
  price: 3200,
}

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
    keys: () => [...data.keys()],
  }
}

test('adds a product, then increments quantity for the same configuration', () => {
  let items = addCartItem([], ring)
  assert.equal(items.length, 1)
  assert.equal(items[0].name, 'Gold Ring')
  assert.equal(items[0].quantity, 1)
  assert.equal(items[0].image, '/media/gold-ring.webp')

  items = addCartItem(items, ring)
  assert.equal(items.length, 1)
  assert.equal(items[0].quantity, 2)
  assert.equal(cartItemCount(items), 2)
})

test('keeps different variants and options as separate lines', () => {
  let items = addCartItem([], ring, { variant: 'Gold', options: { Size: '18' } })
  items = addCartItem(items, ring, { variant: 'Gold', options: { Size: '18' } })
  items = addCartItem(items, ring, { variant: 'Silver', options: { Size: '18' } })
  items = addCartItem(items, ring, { variant: 'Gold', options: { Size: '20' } })
  assert.equal(items.length, 3)
  assert.deepEqual(items.map((it) => it.quantity), [2, 1, 1])
  assert.deepEqual(cartItemSpecs(items[0]), ['Variant: Gold', 'Size: 18'])
  assert.notEqual(
    makeCartItemId('product-1', 'Gold', { Size: '18' }),
    makeCartItemId('product-1', 'Silver', { Size: '18' }),
  )
})

test('adds another product and removes only the chosen line', () => {
  let items = addCartItem([], ring)
  items = addCartItem(items, necklace)
  assert.equal(items.length, 2)
  items = removeCartItem(items, items[0].id)
  assert.equal(items.length, 1)
  assert.equal(items[0].id, makeCartItemId('product-2'))
  assert.equal(items[0].productId, 'product-2')
})

test('updates quantity and rejects invalid quantities', () => {
  let items = addCartItem([], ring)
  const id = items[0].id
  items = updateCartItemQuantity(items, id, 4)
  assert.equal(items[0].quantity, 4)
  items = updateCartItemQuantity(items, id, 0)
  assert.equal(items[0].quantity, 4)
  items = updateCartItemQuantity(items, id, 'abc')
  assert.equal(items[0].quantity, 4)
  items = updateCartItemQuantity(items, id, 1000)
  assert.equal(items[0].quantity, MAX_QUANTITY)
})

test('calculates item count and estimated subtotal with optional prices', () => {
  let items = addCartItem([], ring)
  items = addCartItem(items, necklace, { quantity: 2 })
  items = addCartItem(items, { id: 'no-price', slug: 'no-price', name: 'Ask us', href: '/product/no-price' })
  assert.equal(cartItemCount(items), 4)
  assert.equal(cartSubtotal(items), 2500 + 3200 * 2)
})

test('persists and restores the basket from its own storage key', () => {
  const storage = memoryStorage({ 'unrelated:key': 'keep me' })
  let items = addCartItem([], ring, { variant: 'Gold', options: { Size: '18' } })
  items = addCartItem(items, necklace)
  assert.equal(saveCart(items, storage), true)

  const saved = JSON.parse(storage.getItem(CART_STORAGE_KEY))
  assert.equal(saved.version, CART_VERSION)
  assert.equal(saved.items.length, 2)

  const restored = loadCart(storage)
  assert.equal(restored.length, 2)
  assert.equal(restored[0].variant, 'Gold')
  assert.equal(restored[0].options.Size, '18')
  assert.equal(storage.getItem('unrelated:key'), 'keep me')

  saveCart([], storage)
  assert.deepEqual(loadCart(storage), [])
  assert.equal(storage.getItem('unrelated:key'), 'keep me')
})

test('handles missing, malformed and outdated stored data without throwing', () => {
  assert.deepEqual(loadCart(memoryStorage()), [])
  assert.deepEqual(loadCart(memoryStorage({ [CART_STORAGE_KEY]: '{not json' })), [])
  assert.deepEqual(loadCart(memoryStorage({ [CART_STORAGE_KEY]: JSON.stringify({ version: 999, items: [ring] }) })), [])
  assert.deepEqual(loadCart(memoryStorage({ [CART_STORAGE_KEY]: JSON.stringify({ version: CART_VERSION, items: 'nope' }) })), [])
  assert.deepEqual(loadCart(null), [])
})

test('drops invalid restored lines, merges duplicates and clamps quantities', () => {
  const valid = sanitizeCartItem({
    productId: 'product-1',
    name: 'Gold Ring',
    slug: 'gold-ring',
    href: '/product/gold-ring',
    variant: null,
    options: { Size: '18' },
    quantity: 2,
  })
  assert.ok(valid)
  const raw = JSON.stringify({
    version: CART_VERSION,
    items: [
      valid,
      { ...valid, quantity: 3 },
      { ...valid, productId: '', quantity: 1 },
      { ...valid, quantity: 0 },
      { ...valid, quantity: 1.5 },
      { ...valid, slug: 'bad slug with spaces', href: '', quantity: 1 },
      { ...valid, slug: '', href: 'javascript:alert(1)', quantity: 1 },
      { ...valid, options: { Size: '20' }, quantity: 500 },
      null,
    ],
  })
  const restored = loadCart(memoryStorage({ [CART_STORAGE_KEY]: raw }))
  assert.equal(restored.length, 2)
  assert.equal(restored[0].quantity, 5)
  assert.equal(restored[1].quantity, MAX_QUANTITY)
  assert.ok(restored.every((it) => it.href.startsWith('/product/')))
})

test('builds one consolidated WhatsApp message with links, options and prices', () => {
  let items = addCartItem([], ring, { variant: 'Gold', options: { Size: '18' } })
  items = addCartItem(items, necklace, { quantity: 2 })
  const message = buildBasketEnquiryMessage(items, { origin: 'https://shop.example' })

  assert.match(message, /^Hello, I would like to enquire about the following products:/)
  assert.match(message, /1\. Gold Ring\n   Variant: Gold\n   Size: 18\n   Price: ₹2,500\n   Quantity: 1\n   Product Link: https:\/\/shop\.example\/product\/gold-ring/)
  assert.match(message, /2\. Silver Necklace\n   Price: ₹3,200\n   Quantity: 2\n   Product Link: https:\/\/shop\.example\/product\/silver-necklace/)
  assert.match(message, /Please share the details and availability\./)
  assert.equal(message.includes('product-1'), false)
  assert.equal(message.includes('product-2'), false)

  const url = buildBasketEnquiryUrl(items, { whatsapp: '+91 98765 43210', origin: 'https://shop.example' })
  assert.ok(url.startsWith('https://wa.me/919876543210?text='))
  assert.equal(decodeURIComponent(url.split('?text=')[1]), message)
})

test('encodes special characters and long names, and refuses empty baskets or missing numbers', () => {
  const longName = 'Handcrafted Antique Finish Temple Jewellery Necklace with Peacock Motif & Pearl Drop'
  let items = addCartItem([], { ...ring, name: `Ring & "Special" / 100% ${longName}`, slug: 'special-ring', href: '/product/special-ring' })
  items = addCartItem(items, { ...necklace, id: 'product-3', slug: 'special-necklace', name: 'Necklace #2?', href: '/product/special-necklace' })

  const message = buildBasketEnquiryMessage(items, { origin: 'https://shop.example' })
  assert.match(message, /Ring & "Special" \/ 100% Handcrafted Antique Finish/)
  assert.match(message, /Necklace #2\?/)
  const encoded = buildWhatsAppUrl('919876543210', message)
  assert.equal(encoded.includes(' '), false)
  assert.equal(encoded.includes('#'), false)
  assert.equal(encoded.includes('"'), false)

  assert.equal(buildBasketEnquiryUrl([], { whatsapp: '919876543210' }), null)
  assert.equal(buildBasketEnquiryUrl(items, { whatsapp: '' }), null)
  assert.equal(buildBasketEnquiryUrl(items, { whatsapp: '   ' }), null)
  assert.equal(buildBasketEnquiryMessage([]), '')
  assert.equal(buildWhatsAppUrl('', message), null)
})

test('builds an optional WhatsApp summary link for a placed UPI order', () => {
  const url = buildOrderWhatsAppUrl(
    {
      orderNumber: 'VES-20261225-ABC123',
      total: 1598,
      upiTransactionId: 'UTR436012345678',
      customerName: 'Aarav',
      customerPhone: '+91 98765 11223',
      shippingAddress: '42 Residency Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560001',
      items: [{ productName: 'Gold Ring', variantLabel: 'Size 16', quantity: 2 }],
    },
    '919876543210',
  )
  assert.ok(url.startsWith('https://wa.me/919876543210?text='))
  const text = decodeURIComponent(url.split('?text=')[1])
  assert.match(text, /VES-20261225-ABC123/)
  assert.match(text, /UTR436012345678/)
  assert.match(text, /Gold Ring \(Size 16\) × 2/)
})

test('stores and restores recent orders and checks in localStorage without duplicates', () => {
  const local = memoryStorage()
  const session = memoryStorage({ 'volta:order-token:VES-999': 'sess-tok' })

  assert.deepEqual(loadRecentOrders(memoryStorage({ [RECENT_ORDERS_KEY]: '{bad' })), [])

  saveRecentOrder({ orderNumber: 'ves-101', orderToken: 'tok-1', total: 799, status: 'payment_submitted', source: 'ordered' }, local)
  saveRecentOrder({ orderNumber: 'VES-102', orderToken: 'tok-2', total: 1598, status: 'shipped', source: 'checked' }, local)
  // Re-checking an order that was placed here keeps its 'ordered' badge while refreshing status & token.
  saveRecentOrder({ orderNumber: 'VES-101', orderToken: 'tok-1b', total: 799, status: 'confirmed', source: 'checked' }, local)

  const recent = loadRecentOrders(local)
  assert.equal(recent.length, 2)
  assert.equal(recent[0].orderNumber, 'VES-101')
  assert.equal(recent[0].status, 'confirmed')
  assert.equal(recent[0].source, 'ordered')
  assert.equal(getOrderToken('ves-101', local, session), 'tok-1b')
  assert.equal(getOrderToken('ves-999', local, session), 'sess-tok')

  removeRecentOrder('VES-102', local)
  assert.equal(loadRecentOrders(local).length, 1)
  clearRecentOrders(local)
  assert.deepEqual(loadRecentOrders(local), [])
})
