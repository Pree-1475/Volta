export const RECENT_ORDERS_KEY = 'volta:recent-orders'
export const RECENT_ORDERS_VERSION = 1
export const MAX_RECENT_ORDERS = 10
const ORDER_TOKEN_PREFIX = 'volta:order-token:'

function defaultStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null
  } catch {
    return null
  }
}

function defaultSessionStorage() {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage : null
  } catch {
    return null
  }
}

export function sanitizeRecentOrder(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const orderNumber = typeof raw.orderNumber === 'string' ? raw.orderNumber.trim().toUpperCase() : ''
  const orderToken = typeof raw.orderToken === 'string' ? raw.orderToken.trim() : ''
  if (!orderNumber || !orderToken) return null

  return {
    orderNumber,
    orderToken,
    customerName: typeof raw.customerName === 'string' ? raw.customerName.trim() : '',
    total: Number.isFinite(Number(raw.total)) ? Number(raw.total) : 0,
    status: typeof raw.status === 'string' ? raw.status : 'pending_payment',
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : '',
    savedAt: Number.isFinite(Number(raw.savedAt)) ? Number(raw.savedAt) : Date.now(),
    source: raw.source === 'ordered' ? 'ordered' : 'checked',
  }
}

export function loadRecentOrders(storage = defaultStorage()) {
  if (!storage) return []
  try {
    const raw = storage.getItem(RECENT_ORDERS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!parsed || parsed.version !== RECENT_ORDERS_VERSION || !Array.isArray(parsed.items)) return []

    const seen = new Set()
    const out = []
    for (const item of parsed.items) {
      const clean = sanitizeRecentOrder(item)
      if (!clean || seen.has(clean.orderNumber)) continue
      seen.add(clean.orderNumber)
      out.push(clean)
      if (out.length >= MAX_RECENT_ORDERS) break
    }
    return out
  } catch {
    return []
  }
}

export function saveRecentOrdersList(items, storage = defaultStorage()) {
  if (!storage) return false
  try {
    storage.setItem(
      RECENT_ORDERS_KEY,
      JSON.stringify({ version: RECENT_ORDERS_VERSION, items: items.slice(0, MAX_RECENT_ORDERS) }),
    )
    return true
  } catch {
    return false
  }
}

/** Records an order placed or looked up in this browser so it appears under recent orders/checks. */
export function saveRecentOrder(entry, storage = defaultStorage()) {
  const clean = sanitizeRecentOrder({ ...entry, savedAt: Date.now() })
  if (!clean) return []
  const existing = loadRecentOrders(storage)
  const prev = existing.find((item) => item.orderNumber === clean.orderNumber)
  const merged = {
    ...clean,
    source: prev?.source === 'ordered' ? 'ordered' : clean.source,
  }
  const next = [merged, ...existing.filter((item) => item.orderNumber !== clean.orderNumber)].slice(0, MAX_RECENT_ORDERS)
  saveRecentOrdersList(next, storage)
  return next
}

export function removeRecentOrder(orderNumber, storage = defaultStorage()) {
  const target = String(orderNumber || '').trim().toUpperCase()
  const next = loadRecentOrders(storage).filter((item) => item.orderNumber !== target)
  saveRecentOrdersList(next, storage)
  return next
}

export function clearRecentOrders(storage = defaultStorage()) {
  saveRecentOrdersList([], storage)
  return []
}

/** Looks up the signed order token from localStorage first, then sessionStorage. */
export function getOrderToken(orderNumber, storage = defaultStorage(), session = defaultSessionStorage()) {
  const target = String(orderNumber || '').trim().toUpperCase()
  if (!target) return ''
  const match = loadRecentOrders(storage).find((item) => item.orderNumber === target)
  if (match?.orderToken) return match.orderToken
  try {
    return session?.getItem(`${ORDER_TOKEN_PREFIX}${target}`) || ''
  } catch {
    return ''
  }
}
