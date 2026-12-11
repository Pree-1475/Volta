import { CURRENCY } from '../constants/currency.js'

/** Formats a number as a price. Zero / null / non-finite values render the obvious placeholder string. */
export function formatPrice(value) {
  if (!value || !Number.isFinite(value)) return CURRENCY.placeholder
  return new Intl.NumberFormat(CURRENCY.locale, { style: 'currency', currency: CURRENCY.currency, maximumFractionDigits: 0 }).format(value)
}
