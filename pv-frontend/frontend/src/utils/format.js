/**
 * Format utilities shared across the application.
 */

/**
 * Format a monetary amount.
 * Returns null when amount is null/undefined so callers can show a fallback.
 */
export function formatMoney(amount, currency = 'INR') {
  if (amount == null) return null
  const num = typeof amount === 'string' ? parseFloat(amount) : amount
  if (!Number.isFinite(num)) return null
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(num)
  } catch {
    return `${currency} ${num.toFixed(2)}`
  }
}

/**
 * Format an ISO timestamp.
 * @param {string|Date} value
 * @param {boolean} includeTime
 */
export function formatDate(value, includeTime = false) {
  if (!value) return '—'
  const d = value instanceof Date ? value : new Date(value)
  if (isNaN(d)) return '—'
  const opts = includeTime
    ? { dateStyle: 'medium', timeStyle: 'short' }
    : { dateStyle: 'medium' }
  return new Intl.DateTimeFormat('en-IN', opts).format(d)
}
