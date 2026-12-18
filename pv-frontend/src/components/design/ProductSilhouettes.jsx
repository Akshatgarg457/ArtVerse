/**
 * High-quality vector silhouettes for garments & products.
 * Supports distinct 'front' and 'back' views for all product categories.
 */
export function ProductSilhouette({
  categoryId,
  typeId,
  color = '#FFFFFF',
  placement = 'front',
  className = '',
}) {
  const isBack = placement === 'back';

  const isDarkColor = (hex) => {
    if (!hex) return false;
    const c = hex.replace('#', '');
    if (c.length !== 6) return false;
    const rgb = parseInt(c, 16);
    const r = (rgb >> 16) & 0xff;
    const g = (rgb >> 8) & 0xff;
    const b = (rgb >> 0) & 0xff;
    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return luma < 128;
  };

  const dark = isDarkColor(color);
  const strokeColor = dark ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.2)';
  const shadowFill = dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const seamColor = dark ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.16)';
  const tagColor = dark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.3)';

  // ==========================================
  // T-SHIRT SILHOUETTES (FRONT & BACK)
  // ==========================================
  if (categoryId === 't-shirt') {
    // 1. FULL SLEEVE T-SHIRT
    if (typeId === 'full-sleeve') {
      return (
        <svg viewBox="0 0 500 560" className={className} style={{ width: '100%', height: '100%' }}>
          <defs>
            <linearGradient id="fsShade" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fff" stopOpacity={dark ? 0.08 : 0.12} />
              <stop offset="100%" stopColor="#000" stopOpacity={dark ? 0.25 : 0.18} />
            </linearGradient>
            <filter id="fsShadow" x="-10%" y="-10%" width="120%" height="120%">
              <feDropShadow dx="0" dy="8" stdDeviation="10" floodOpacity="0.16" />
            </filter>
          </defs>
          <g filter="url(#fsShadow)">
            {/* Full sleeve contour */}
            <path
              d="M170,55 Q250,75 330,55 L385,85 L485,300 L440,320 L375,170 L375,510 Q250,520 125,510 L125,170 L60,320 L15,300 L115,85 Z"
              fill={color}
              stroke={strokeColor}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path
              d="M170,55 Q250,75 330,55 L385,85 L485,300 L440,320 L375,170 L375,510 Q250,520 125,510 L125,170 L60,320 L15,300 L115,85 Z"
              fill="url(#fsShade)"
            />
            {/* Ribbed Wrist Cuffs */}
            <path d="M485,300 L440,320 L445,335 L490,315 Z" fill={shadowFill} stroke={seamColor} strokeWidth="1.5" />
            <path d="M60,320 L15,300 L10,315 L55,335 Z" fill={shadowFill} stroke={seamColor} strokeWidth="1.5" />

            {!isBack ? (
              /* FRONT VIEW */
              <>
                {/* Front scoop collar */}
                <path d="M170,55 Q250,115 330,55 Q250,75 170,55 Z" fill={shadowFill} stroke={seamColor} strokeWidth="2.2" />
                <line x1="125" y1="170" x2="170" y2="55" stroke={seamColor} strokeWidth="1.8" strokeDasharray="3,3" />
                <line x1="375" y1="170" x2="330" y2="55" stroke={seamColor} strokeWidth="1.8" strokeDasharray="3,3" />
              </>
            ) : (
              /* BACK VIEW */
              <>
                {/* Back high neckline (shallow) */}
                <path d="M170,55 Q250,68 330,55 Q250,60 170,55 Z" fill={shadowFill} stroke={seamColor} strokeWidth="2.2" />
                {/* Back neck tape & tag */}
                <rect x="238" y="70" width="24" height="18" rx="2" fill={shadowFill} stroke={tagColor} strokeWidth="1.2" />
                <line x1="242" y1="76" x2="258" y2="76" stroke={tagColor} strokeWidth="1.2" />
                {/* Back Shoulder Yoke Stitch */}
                <path d="M130,115 Q250,130 370,115" stroke={seamColor} strokeWidth="1.8" strokeDasharray="4,3" fill="none" />
                {/* Back Center Seam */}
                <line x1="250" y1="90" x2="250" y2="495" stroke={seamColor} strokeWidth="1.2" strokeDasharray="5,5" />
              </>
            )}

            <line x1="125" y1="495" x2="375" y2="495" stroke={seamColor} strokeWidth="1.5" strokeDasharray="4,4" />
          </g>
        </svg>
      );
    }

    // 2. OVERSIZED T-SHIRT
    if (typeId === 'oversized') {
      return (
        <svg viewBox="0 0 500 560" className={className} style={{ width: '100%', height: '100%' }}>
          <defs>
            <filter id="osShadow">
              <feDropShadow dx="0" dy="10" stdDeviation="12" floodOpacity="0.18" />
            </filter>
          </defs>
          <g filter="url(#osShadow)">
            {/* Wide boxy drop shoulder silhouette */}
            <path
              d="M160,50 Q250,70 340,50 L425,85 L475,225 L415,245 L385,160 L385,520 Q250,530 115,520 L115,160 L85,245 L25,225 L75,85 Z"
              fill={color}
              stroke={strokeColor}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            {!isBack ? (
              /* FRONT VIEW */
              <>
                <path d="M160,50 Q250,120 340,50 Q250,70 160,50 Z" fill={shadowFill} stroke={seamColor} strokeWidth="2.5" />
                <line x1="100" y1="140" x2="160" y2="50" stroke={seamColor} strokeWidth="2" strokeDasharray="4,3" />
                <line x1="400" y1="140" x2="340" y2="50" stroke={seamColor} strokeWidth="2" strokeDasharray="4,3" />
              </>
            ) : (
              /* BACK VIEW */
              <>
                {/* Back shallow collar */}
                <path d="M160,50 Q250,65 340,50 Q250,58 160,50 Z" fill={shadowFill} stroke={seamColor} strokeWidth="2.5" />
                {/* Brand label print patch on inner back neck */}
                <rect x="235" y="68" width="30" height="20" rx="3" fill={shadowFill} stroke={tagColor} strokeWidth="1.2" />
                {/* Back oversized yoke cut across shoulders */}
                <path d="M120,130 Q250,145 380,130" stroke={seamColor} strokeWidth="2" strokeDasharray="4,4" fill="none" />
                {/* Drop shoulder back seams */}
                <line x1="100" y1="140" x2="160" y2="50" stroke={seamColor} strokeWidth="2" />
                <line x1="400" y1="140" x2="340" y2="50" stroke={seamColor} strokeWidth="2" />
              </>
            )}
            <line x1="115" y1="505" x2="385" y2="505" stroke={seamColor} strokeWidth="2" strokeDasharray="5,4" />
          </g>
        </svg>
      );
    }

    // 3. CLASSIC POLO T-SHIRT
    if (typeId === 'polo') {
      return (
        <svg viewBox="0 0 500 560" className={className} style={{ width: '100%', height: '100%' }}>
          <g>
            <path
              d="M170,55 Q250,70 330,55 L410,85 L450,190 L395,210 L365,150 L365,510 Q250,520 135,510 L135,150 L105,210 L50,190 L90,85 Z"
              fill={color}
              stroke={strokeColor}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            {!isBack ? (
              /* FRONT VIEW: Collar flaps + Button placket */
              <>
                <path d="M170,55 L220,135 L250,95 L280,135 L330,55 Q250,75 170,55 Z" fill={shadowFill} stroke={seamColor} strokeWidth="2" />
                <rect x="238" y="95" width="24" height="110" rx="3" fill={shadowFill} stroke={seamColor} strokeWidth="1.5" />
                <circle cx="250" cy="120" r="3.5" fill={dark ? '#fff' : '#333'} />
                <circle cx="250" cy="155" r="3.5" fill={dark ? '#fff' : '#333'} />
                <circle cx="250" cy="190" r="3.5" fill={dark ? '#fff' : '#333'} />
              </>
            ) : (
              /* BACK VIEW: Clean turned-down collar back, NO placket, shoulder yoke */
              <>
                <path d="M170,55 Q250,45 330,55 L320,75 Q250,68 180,75 Z" fill={shadowFill} stroke={seamColor} strokeWidth="2.2" />
                <path d="M140,110 Q250,122 360,110" stroke={seamColor} strokeWidth="1.8" strokeDasharray="4,3" fill="none" />
                <rect x="238" y="80" width="24" height="16" rx="2" fill={shadowFill} stroke={tagColor} strokeWidth="1" />
              </>
            )}
            <line x1="135" y1="495" x2="365" y2="495" stroke={seamColor} strokeWidth="1.5" strokeDasharray="4,4" />
          </g>
        </svg>
      );
    }

    // 4. V-NECK CLASSIC TEE
    if (typeId === 'v-neck') {
      return (
        <svg viewBox="0 0 500 560" className={className} style={{ width: '100%', height: '100%' }}>
          <g>
            <path
              d="M170,55 Q250,70 330,55 L405,85 L450,190 L390,210 L365,150 L365,505 Q250,515 135,505 L135,150 L110,210 L50,190 L95,85 Z"
              fill={color}
              stroke={strokeColor}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            {!isBack ? (
              /* FRONT VIEW: Sharp V-neck collar */
              <>
                <path d="M170,55 L250,140 L330,55 Q250,70 170,55 Z" fill={shadowFill} stroke={seamColor} strokeWidth="2.5" />
              </>
            ) : (
              /* BACK VIEW: High crew nape (NO V-cut in back!) */
              <>
                <path d="M170,55 Q250,66 330,55 Q250,58 170,55 Z" fill={shadowFill} stroke={seamColor} strokeWidth="2.2" />
                <rect x="238" y="70" width="24" height="16" rx="2" fill={shadowFill} stroke={tagColor} strokeWidth="1.2" />
                <path d="M140,110 Q250,122 360,110" stroke={seamColor} strokeWidth="1.8" strokeDasharray="4,3" fill="none" />
              </>
            )}
            <line x1="135" y1="150" x2="170" y2="55" stroke={seamColor} strokeWidth="1.8" strokeDasharray="3,3" />
            <line x1="365" y1="150" x2="330" y2="55" stroke={seamColor} strokeWidth="1.8" strokeDasharray="3,3" />
            <line x1="135" y1="490" x2="365" y2="490" stroke={seamColor} strokeWidth="1.5" strokeDasharray="4,4" />
          </g>
        </svg>
      );
    }

    // 5. HALF SLEEVE & SLIM FIT (STANDARD CUT)
    return (
      <svg viewBox="0 0 500 560" className={className} style={{ width: '100%', height: '100%' }}>
        <defs>
          <filter id="hsShadow">
            <feDropShadow dx="0" dy="8" stdDeviation="10" floodOpacity="0.15" />
          </filter>
        </defs>
        <g filter="url(#hsShadow)">
          <path
            d="M170,55 Q250,75 330,55 L405,85 L450,190 L390,210 L365,150 L365,505 Q250,515 135,505 L135,150 L110,210 L50,190 L95,85 Z"
            fill={color}
            stroke={strokeColor}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {!isBack ? (
            /* FRONT VIEW */
            <>
              <path d="M170,55 Q250,115 330,55 Q250,75 170,55 Z" fill={shadowFill} stroke={seamColor} strokeWidth="2.2" />
            </>
          ) : (
            /* BACK VIEW: High collar, neck tag, shoulder yoke stitch */
            <>
              <path d="M170,55 Q250,68 330,55 Q250,60 170,55 Z" fill={shadowFill} stroke={seamColor} strokeWidth="2.2" />
              <rect x="238" y="70" width="24" height="16" rx="2" fill={shadowFill} stroke={tagColor} strokeWidth="1.2" />
              <path d="M140,110 Q250,122 360,110" stroke={seamColor} strokeWidth="1.8" strokeDasharray="4,3" fill="none" />
              <line x1="250" y1="88" x2="250" y2="480" stroke={seamColor} strokeWidth="1.2" strokeDasharray="5,5" />
            </>
          )}
          <line x1="135" y1="150" x2="170" y2="55" stroke={seamColor} strokeWidth="1.8" strokeDasharray="3,3" />
          <line x1="365" y1="150" x2="330" y2="55" stroke={seamColor} strokeWidth="1.8" strokeDasharray="3,3" />
          <line x1="135" y1="490" x2="365" y2="490" stroke={seamColor} strokeWidth="1.5" strokeDasharray="4,4" />
        </g>
      </svg>
    );
  }

  // ==========================================
  // HOODIE SILHOUETTES (FRONT & BACK)
  // ==========================================
  if (categoryId === 'hoodie') {
    return (
      <svg viewBox="0 0 500 560" className={className} style={{ width: '100%', height: '100%' }}>
        <g>
          {/* Main Body & Arms */}
          <path
            d="M165,85 Q250,105 335,85 L395,110 L480,310 L435,330 L380,180 L380,515 Q250,525 120,515 L120,180 L65,330 L20,310 L105,110 Z"
            fill={color}
            stroke={strokeColor}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {!isBack ? (
            /* FRONT VIEW: Drawstrings, Front Hood Opening, Kangaroo Pouch */
            <>
              {/* Hood Contour behind head */}
              <path
                d="M160,85 C140,20 180,5 250,5 C320,5 360,20 340,85 Z"
                fill={shadowFill}
                stroke={strokeColor}
                strokeWidth="2.5"
              />
              {/* Hood Front Opening */}
              <path
                d="M175,85 C190,40 220,30 250,30 C280,30 310,40 325,85 C310,135 190,135 175,85 Z"
                fill={shadowFill}
                stroke={seamColor}
                strokeWidth="2"
              />
              {/* Drawstrings */}
              <path d="M225,125 Q220,180 215,225" stroke={dark ? '#fff' : '#333'} strokeWidth="3" strokeLinecap="round" fill="none" />
              <path d="M275,125 Q280,180 285,225" stroke={dark ? '#fff' : '#333'} strokeWidth="3" strokeLinecap="round" fill="none" />

              {/* Kangaroo Pocket or Zipper */}
              {typeId !== 'zip-up' ? (
                <path d="M185,340 L315,340 L345,460 L155,460 Z" fill={shadowFill} stroke={seamColor} strokeWidth="2" />
              ) : (
                <>
                  <line x1="250" y1="95" x2="250" y2="515" stroke={seamColor} strokeWidth="3.5" />
                  <path d="M175,350 L240,350 L240,460 L155,460 Z" fill={shadowFill} stroke={seamColor} strokeWidth="2" />
                  <path d="M325,350 L260,350 L260,460 L345,460 Z" fill={shadowFill} stroke={seamColor} strokeWidth="2" />
                </>
              )}
            </>
          ) : (
            /* BACK VIEW: Draped Hood over Upper Back, NO kangaroo pouch, clean fleece back panel */
            <>
              {/* The Hood draped down on back */}
              <path
                d="M170,85 C180,30 220,20 250,20 C280,20 320,30 330,85 C345,170 315,220 250,220 C185,220 155,170 170,85 Z"
                fill={shadowFill}
                stroke={seamColor}
                strokeWidth="2.5"
              />
              {/* Center spine seam of the hood */}
              <line x1="250" y1="20" x2="250" y2="220" stroke={seamColor} strokeWidth="2" strokeDasharray="4,3" />
              {/* Hood fold accents */}
              <path d="M210,170 Q250,195 290,170" fill="none" stroke={seamColor} strokeWidth="1.8" />
              {/* Back center body seam */}
              <line x1="250" y1="225" x2="250" y2="495" stroke={seamColor} strokeWidth="1.5" strokeDasharray="5,5" />
            </>
          )}

          {/* Ribbed Bottom & Cuffs */}
          <rect x="120" y="495" width="260" height="20" fill={shadowFill} stroke={seamColor} strokeWidth="1.5" />
        </g>
      </svg>
    );
  }

  // ==========================================
  // WATCH SILHOUETTE (FRONT & BACK)
  // ==========================================
  if (categoryId === 'watch') {
    return (
      <svg viewBox="0 0 500 560" className={className} style={{ width: '100%', height: '100%' }}>
        <g>
          {/* Top Strap */}
          <rect x="200" y="20" width="100" height="150" rx="8" fill={color} stroke={strokeColor} strokeWidth="3" />
          <line x1="208" y1="25" x2="208" y2="165" stroke={seamColor} strokeWidth="2" strokeDasharray="5,4" />
          <line x1="292" y1="25" x2="292" y2="165" stroke={seamColor} strokeWidth="2" strokeDasharray="5,4" />
          {/* Bottom Strap */}
          <rect x="200" y="390" width="100" height="150" rx="8" fill={color} stroke={strokeColor} strokeWidth="3" />
          <line x1="208" y1="395" x2="208" y2="535" stroke={seamColor} strokeWidth="2" strokeDasharray="5,4" />
          <line x1="292" y1="395" x2="292" y2="535" stroke={seamColor} strokeWidth="2" strokeDasharray="5,4" />

          {/* Outer Case */}
          <circle cx="250" cy="280" r="130" fill={dark ? '#222' : '#E5E7EB'} stroke={strokeColor} strokeWidth="6" />

          {!isBack ? (
            /* FRONT VIEW: Watch dial, hour marks, hands, crown button */
            <>
              <circle cx="250" cy="280" r="118" fill={dark ? '#111' : '#F9FAFB'} stroke={seamColor} strokeWidth="3" />
              <circle cx="250" cy="280" r="110" fill={color} stroke={seamColor} strokeWidth="1.5" />
              <rect x="380" y="265" width="16" height="30" rx="3" fill="#999" stroke="#666" strokeWidth="2" />
              <circle cx="250" cy="180" r="3" fill={dark ? '#fff' : '#222'} />
              <circle cx="350" cy="280" r="3" fill={dark ? '#fff' : '#222'} />
              <circle cx="250" cy="380" r="3" fill={dark ? '#fff' : '#222'} />
              <circle cx="150" cy="280" r="3" fill={dark ? '#fff' : '#222'} />
              <line x1="250" y1="280" x2="250" y2="215" stroke={dark ? '#FFF' : '#111'} strokeWidth="4" strokeLinecap="round" />
              <line x1="250" y1="280" x2="305" y2="280" stroke={dark ? '#FFF' : '#111'} strokeWidth="3" strokeLinecap="round" />
              <circle cx="250" cy="280" r="6" fill="#DC2626" />

              {typeId === 'chronograph' && (
                <>
                  {/* Triple chronograph sub-dials */}
                  <circle cx="250" cy="218" r="27" fill={dark ? '#0b0b0b' : '#ffffff'} stroke={seamColor} strokeWidth="2" />
                  <circle cx="304" cy="312" r="27" fill={dark ? '#0b0b0b' : '#ffffff'} stroke={seamColor} strokeWidth="2" />
                  <circle cx="196" cy="312" r="27" fill={dark ? '#0b0b0b' : '#ffffff'} stroke={seamColor} strokeWidth="2" />
                  <line x1="250" y1="218" x2="250" y2="200" stroke={dark ? '#ccc' : '#444'} strokeWidth="2" strokeLinecap="round" />
                  <line x1="304" y1="312" x2="318" y2="300" stroke={dark ? '#ccc' : '#444'} strokeWidth="2" strokeLinecap="round" />
                  <line x1="196" y1="312" x2="182" y2="300" stroke={dark ? '#ccc' : '#444'} strokeWidth="2" strokeLinecap="round" />
                  {/* Chronograph pushers */}
                  <rect x="384" y="228" width="14" height="22" rx="3" fill="#999" stroke="#666" strokeWidth="2" />
                  <rect x="384" y="300" width="14" height="22" rx="3" fill="#999" stroke="#666" strokeWidth="2" />
                </>
              )}
            </>
          ) : (
            /* BACK VIEW: Engraved Stainless Steel Caseback, Optical Sensor Window & Screws */
            <>
              {/* Solid brushed caseback */}
              <circle cx="250" cy="280" r="118" fill={dark ? '#1a1a1a' : '#d1d5db'} stroke="#64748b" strokeWidth="3" />
              {/* Circular engraving ring */}
              <circle cx="250" cy="280" r="95" fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="6,4" />
              {/* Optical Health/Bio Sensor Lens */}
              <circle cx="250" cy="280" r="45" fill={dark ? '#050505' : '#1f2937'} stroke="#475569" strokeWidth="3" />
              <circle cx="250" cy="280" r="16" fill="#10b981" opacity="0.85" />
              <circle cx="236" cy="280" r="4" fill="#ef4444" opacity="0.8" />
              <circle cx="264" cy="280" r="4" fill="#3b82f6" opacity="0.8" />
              {/* 4 Screws on Caseback Rim */}
              <circle cx="250" cy="190" r="4" fill="#9ca3af" stroke="#475569" strokeWidth="1" />
              <circle cx="340" cy="280" r="4" fill="#9ca3af" stroke="#475569" strokeWidth="1" />
              <circle cx="250" cy="370" r="4" fill="#9ca3af" stroke="#475569" strokeWidth="1" />
              <circle cx="160" cy="280" r="4" fill="#9ca3af" stroke="#475569" strokeWidth="1" />
              {/* Strap Quick-Release Pins */}
              <rect x="235" y="155" width="30" height="6" rx="2" fill="#475569" />
              <rect x="235" y="390" width="30" height="6" rx="2" fill="#475569" />
            </>
          )}
        </g>
      </svg>
    );
  }

  // ==========================================
  // BAG SILHOUETTES (FRONT & BACK)
  // ==========================================
  if (categoryId === 'bag') {
    if (typeId === 'canvas-tote') {
      return (
        <svg viewBox="0 0 500 560" className={className} style={{ width: '100%', height: '100%' }}>
          <g>
            {/* Shoulder Straps */}
            <path d="M180,180 C180,20 320,20 320,180" fill="none" stroke={color} strokeWidth="22" strokeLinecap="round" />
            <path d="M180,180 C180,20 320,20 320,180" fill="none" stroke={strokeColor} strokeWidth="2" strokeDasharray="4,4" />
            {/* Main Tote Body */}
            <path d="M110,180 L390,180 L370,520 Q250,535 130,520 Z" fill={color} stroke={strokeColor} strokeWidth="3" strokeLinejoin="round" />
            {!isBack ? (
              /* FRONT VIEW: Front logo/accent patch */
              <>
                <rect x="170" y="175" width="20" height="40" fill={shadowFill} stroke={seamColor} strokeWidth="1.5" />
                <rect x="310" y="175" width="20" height="40" fill={shadowFill} stroke={seamColor} strokeWidth="1.5" />
                <rect x="220" y="290" width="60" height="45" rx="4" fill={shadowFill} stroke={seamColor} strokeWidth="1.5" />
                <line x1="120" y1="200" x2="380" y2="200" stroke={seamColor} strokeWidth="2" strokeDasharray="5,4" />
              </>
            ) : (
              /* BACK VIEW: Clean canvas back panel */
              <>
                <line x1="120" y1="200" x2="380" y2="200" stroke={seamColor} strokeWidth="2" strokeDasharray="5,4" />
                <line x1="250" y1="200" x2="250" y2="520" stroke={seamColor} strokeWidth="1.5" strokeDasharray="6,6" />
              </>
            )}
          </g>
        </svg>
      );
    }

    // Default: Backpack
    return (
      <svg viewBox="0 0 500 560" className={className} style={{ width: '100%', height: '100%' }}>
        <g>
          {/* Top Carry Handle */}
          <path d="M210,95 C210,40 290,40 290,95" fill="none" stroke="#222" strokeWidth="16" strokeLinecap="round" />
          {/* Narrow side gusset gives the backpack a visible depth in previews. */}
          <path
            d="M362,134 Q398,145 408,177 L421,460 Q411,487 383,482 L370,177 Z"
            fill={color}
            stroke={strokeColor}
            strokeWidth="3"
          />
          <path
            d="M376,164 Q398,178 399,202 L411,458 Q401,475 388,472 L380,195 Z"
            fill={shadowFill}
          />
          {/* Backpack Main Body */}
          <path
            d="M130,170 C130,85 370,85 370,170 L385,480 Q250,510 115,480 Z"
            fill={color}
            stroke={strokeColor}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />

          {!isBack ? (
            /* FRONT VIEW: Zipper flap, front utility pocket */
            <>
              <path d="M145,170 C145,115 355,115 355,170" fill="none" stroke={seamColor} strokeWidth="4" />
              <path d="M150,300 L350,300 L345,465 Q250,480 155,465 Z" fill={shadowFill} stroke={seamColor} strokeWidth="2.5" />
              <line x1="160" y1="320" x2="340" y2="320" stroke={seamColor} strokeWidth="2.5" strokeDasharray="4,3" />
              {typeId === 'school-bag' && (
                <>
                  {/* School bag front flap + buckle strap */}
                  <path
                    d="M145,168 C145,110 355,110 355,168 L355,250 Q250,274 145,250 Z"
                    fill={shadowFill}
                    stroke={seamColor}
                    strokeWidth="2.5"
                  />
                  <rect x="232" y="238" width="36" height="34" rx="5" fill={dark ? '#374151' : '#e2e8f0'} stroke={seamColor} strokeWidth="2" />
                  <rect x="240" y="248" width="20" height="14" rx="2" fill={dark ? '#111827' : '#94a3b8'} />
                  <line x1="160" y1="430" x2="340" y2="430" stroke={dark ? '#cbd5e1' : '#94a3b8'} strokeWidth="7" strokeLinecap="round" opacity="0.55" />
                </>
              )}
            </>
          ) : (
            /* BACK VIEW: Dual ergonomic shoulder straps, chest strap, air-mesh padding cushions */
            <>
              {/* Left Padded Shoulder Strap */}
              <path d="M190,140 Q150,260 170,470" fill="none" stroke="#1e293b" strokeWidth="32" strokeLinecap="round" />
              <path d="M190,140 Q150,260 170,470" fill="none" stroke="#475569" strokeWidth="6" strokeDasharray="8,6" />
              {/* Right Padded Shoulder Strap */}
              <path d="M310,140 Q350,260 330,470" fill="none" stroke="#1e293b" strokeWidth="32" strokeLinecap="round" />
              <path d="M310,140 Q350,260 330,470" fill="none" stroke="#475569" strokeWidth="6" strokeDasharray="8,6" />
              {/* Chest Sternum Buckle Strap */}
              <line x1="155" y1="280" x2="345" y2="280" stroke="#0f172a" strokeWidth="8" />
              <rect x="238" y="274" width="24" height="12" rx="2" fill="#94a3b8" />
              {/* Air Mesh Lumbar Back Cushion */}
              <rect x="210" y="380" width="80" height="70" rx="8" fill={shadowFill} stroke={seamColor} strokeWidth="2" strokeDasharray="4,4" />
            </>
          )}
        </g>
      </svg>
    );
  }

  // Fallback
  return (
    <div style={{ width: '100%', height: '100%', backgroundColor: color, borderRadius: '1rem' }} />
  );
}
