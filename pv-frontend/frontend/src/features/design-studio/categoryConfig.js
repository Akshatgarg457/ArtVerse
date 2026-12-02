/**
 * categoryConfig.js — single source of truth for the Design Studio.
 *
 * STAGE is the outer bounding box of the product mockup SVG.
 * printArea is the pixel region within STAGE where artwork is overlaid.
 * has3D: true only when a Three.js model exists (currently only tshirt).
 * hasBack: true when a back side exists.
 */

export const STAGE = { w: 600, h: 660 }

export const CATEGORIES = [
  {
    id:      'tshirt',
    label:   'T-Shirt',
    icon:    '👕',
    hint:    'Classic tees in multiple fits',
    has3D:   true,
    hasBack: true,
    printArea: { x: 220, y: 180, w: 160, h: 200 },
    fits: ['Regular', 'Oversized', 'Slim', 'Boxy', 'Longline', 'Cropped'],
    sleeveLengths: ['Short', 'Long'],
    colors: ['#ffffff','#000000','#e5e7eb','#1e293b','#ef4444','#3b82f6','#10b981','#f59e0b','#8b5cf6','#ec4899'],
  },
  {
    id:      'hoodie',
    label:   'Hoodie',
    icon:    '🧥',
    hint:    'Comfortable oversized hoodies',
    has3D:   false,
    hasBack: true,
    printArea: { x: 220, y: 160, w: 160, h: 200 },
    fits: ['Regular', 'Oversized'],
    sleeveLengths: ['Long'],
    colors: ['#ffffff','#000000','#e5e7eb','#1e293b','#d97706','#7c3aed','#0369a1','#065f46'],
  },
  {
    id:      'watch',
    label:   'Watch',
    icon:    '⌚',
    hint:    'Custom dial design',
    has3D:   false,
    hasBack: false,
    printArea: { x: 100, y: 200, w: 200, h: 200 },
    fits: [],
    sleeveLengths: [],
    colors: ['#ffffff','#f8fafc','#1e293b','#fef3c7','#fee2e2','#dbeafe','#d1fae5'],
  },
  {
    id:      'bag',
    label:   'School Bag',
    icon:    '🎒',
    hint:    'Personalise the front pocket',
    has3D:   false,
    hasBack: false,
    printArea: { x: 140, y: 140, w: 220, h: 180 },
    fits: [],
    sleeveLengths: [],
    colors: ['#1e293b','#0369a1','#7c3aed','#dc2626','#000000','#065f46'],
  },
]

export function getCategory(id) {
  const norm = (id ?? '').toLowerCase()
  return CATEGORIES.find((c) => c.id === norm || c.label.toLowerCase() === norm) ?? CATEGORIES[0]
}

export const DEFAULT_CATEGORY = CATEGORIES[0]
