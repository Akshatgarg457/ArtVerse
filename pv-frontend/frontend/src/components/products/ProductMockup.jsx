/**
 * Inline SVG mockups for the four product categories.
 * These are purely decorative/illustrative — not real garment photos.
 */
export default function ProductMockup({ category, color = '#e5e7eb', showGuide = false, label, children }) {
  const fill = color

  if (category === 'hoodie') {
    return (
      <svg viewBox="0 0 600 660" xmlns="http://www.w3.org/2000/svg" role="img" aria-label={label ?? 'Hoodie mockup'}>
        <path d="M200 40 Q300 10 400 40 L480 120 L540 160 L520 300 L480 300 L480 640 L120 640 L120 300 L80 300 L60 160 L120 120 Z" fill={fill} stroke="#00000022" strokeWidth="2" />
        <ellipse cx="300" cy="40" rx="60" ry="30" fill={fill} stroke="#00000033" strokeWidth="1.5" />
        {showGuide && <rect x="220" y="160" width="160" height="200" fill="none" stroke="#56c6b8" strokeWidth="1.5" strokeDasharray="6 4" rx="4" />}
        {children}
      </svg>
    )
  }

  if (category === 'watch') {
    return (
      <svg viewBox="0 0 400 600" xmlns="http://www.w3.org/2000/svg" role="img" aria-label={label ?? 'Watch mockup'}>
        <rect x="160" y="30" width="80" height="120" rx="10" fill="#6b7280" />
        <rect x="160" y="450" width="80" height="120" rx="10" fill="#6b7280" />
        <circle cx="200" cy="300" r="130" fill={fill} stroke="#00000022" strokeWidth="3" />
        <circle cx="200" cy="300" r="110" fill="none" stroke="#00000011" strokeWidth="2" />
        <line x1="200" y1="220" x2="200" y2="300" stroke="#374151" strokeWidth="3" strokeLinecap="round" />
        <line x1="200" y1="300" x2="240" y2="300" stroke="#374151" strokeWidth="2" strokeLinecap="round" />
        {showGuide && <circle cx="200" cy="300" r="100" fill="none" stroke="#56c6b8" strokeWidth="1.5" strokeDasharray="6 4" />}
        {children}
      </svg>
    )
  }

  if (category === 'bag' || category === 'schoolbag') {
    return (
      <svg viewBox="0 0 500 580" xmlns="http://www.w3.org/2000/svg" role="img" aria-label={label ?? 'School bag mockup'}>
        <rect x="80" y="120" width="340" height="420" rx="30" fill={fill} stroke="#00000022" strokeWidth="2" />
        <rect x="160" y="60" width="180" height="80" rx="40" fill="none" stroke={fill} strokeWidth="20" />
        <rect x="130" y="260" width="240" height="200" rx="12" fill="none" stroke="#00000022" strokeWidth="2" />
        {showGuide && <rect x="140" y="140" width="220" height="180" fill="none" stroke="#56c6b8" strokeWidth="1.5" strokeDasharray="6 4" rx="4" />}
        {children}
      </svg>
    )
  }

  // Default: T-shirt (front and back share the same silhouette)
  return (
    <svg viewBox="0 0 600 660" xmlns="http://www.w3.org/2000/svg" role="img" aria-label={label ?? 'T-shirt mockup'}>
      <path d="M230 20 Q300 0 370 20 L480 100 L540 200 L460 230 L440 600 L160 600 L140 230 L60 200 L120 100 Z" fill={fill} stroke="#00000022" strokeWidth="2" />
      <path d="M230 20 Q300 55 370 20" fill="none" stroke="#00000033" strokeWidth="1.5" />
      {showGuide && <rect x="220" y="180" width="160" height="200" fill="none" stroke="#56c6b8" strokeWidth="1.5" strokeDasharray="6 4" rx="4" />}
      {children}
    </svg>
  )
}
