import { useState } from 'react';
import './ProductImage.css';

function ProductImage({ src, alt, className = '', loading = 'lazy' }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const showFallback = !src || failedSrc === src;

  if (showFallback) {
    return (
      <div
        className={`cm-product-image cm-product-image--fallback ${className}`.trim()}
        role="img"
        aria-label={`${alt}. No image available.`}
      >
        <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="2.5" />
          <circle cx="9" cy="10" r="1.8" />
          <path d="m4.5 18 5-5 4 3.5 3-2.5 3 4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span>No image available</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      className={`cm-product-image ${className}`.trim()}
      onError={() => setFailedSrc(src)}
    />
  );
}

export default ProductImage;
