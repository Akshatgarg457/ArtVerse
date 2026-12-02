/**
 * renderJsonToDataUrl
 *
 * Renders a Fabric.js JSON string to a PNG data URL using an offscreen
 * fabric.StaticCanvas.  Returns null when json is null/empty.
 *
 * This is used for:
 *  1. Generating frontPreviewUrl / backPreviewUrl before saving a design.
 *  2. Generating artwork textures for the Three.js 3D preview.
 *
 * NOTE: Never claim this creates a "real 3D model".  The Three.js scene uses
 * a procedural geometry; this function merely bakes a flat PNG texture.
 */
export async function renderJsonToDataUrl(json, { width, height, multiplier = 2 } = {}) {
  if (!json) return null
  const { StaticCanvas } = await import('fabric')
  const sc = new StaticCanvas(null, { width, height })
  try {
    await sc.loadFromJSON(json)
    sc.renderAll()
    return sc.toDataURL({ format: 'png', multiplier })
  } finally {
    sc.dispose()
  }
}
