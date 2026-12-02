/**
 * Returns true if WebGL is available in this browser.
 * Cached after the first call.
 */
let _cache = null
export function isWebGLAvailable() {
  if (_cache !== null) return _cache
  try {
    const canvas = document.createElement('canvas')
    _cache = !!(canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
  } catch {
    _cache = false
  }
  return _cache
}
