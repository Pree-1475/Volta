import { mergeCartItems, sanitizeCartItem } from './cartHelpers.js'

export const CART_STORAGE_KEY = 'volta:enquiry-cart'
export const CART_VERSION = 1

function defaultStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null
  } catch {
    return null
  }
}

/** Restores the basket and drops anything malformed. Never throws, so a broken value cannot stop the app. */
export function loadCart(storage = defaultStorage()) {
  if (!storage) return []
  try {
    const raw = storage.getItem(CART_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || parsed.version !== CART_VERSION || !Array.isArray(parsed.items)) return []
    return mergeCartItems(parsed.items.map(sanitizeCartItem).filter(Boolean))
  } catch {
    return []
  }
}

/** Writes only the basket key; other browser storage entries are left alone. */
export function saveCart(items, storage = defaultStorage()) {
  if (!storage) return false
  try {
    const clean = mergeCartItems((items || []).map(sanitizeCartItem).filter(Boolean))
    storage.setItem(CART_STORAGE_KEY, JSON.stringify({ version: CART_VERSION, items: clean }))
    return true
  } catch {
    return false
  }
}
