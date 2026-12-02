/**
 * studioSelection.js
 * Persists the studio wizard selection across the navigation from
 * StudioSelectPage → StudioWorkspace via sessionStorage.
 */

const KEY = 'pv.studio.selection'

export const emptySelection = {
  categoryId:   null,  // e.g. 'tshirt'
  productId:    null,  // backend product id
  variantId:    null,  // backend variant id
  fit:          null,
  sleeveLength: null,
  color:        '#ffffff',
  mode:         'manual', // 'manual' | 'ai'
  remixId:      null,  // source design id for remix
}

export function saveSelection(sel) {
  try { sessionStorage.setItem(KEY, JSON.stringify(sel)) } catch { /* ignore */ }
}

export function loadSelection() {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return { ...emptySelection }
    return { ...emptySelection, ...JSON.parse(raw) }
  } catch {
    return { ...emptySelection }
  }
}

export function clearSelection() {
  try { sessionStorage.removeItem(KEY) } catch { /* ignore */ }
}
