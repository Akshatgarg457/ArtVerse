import { useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import './PreviewPanel2D3D.css';

function PreviewPanel2D3D({ product, customization, designThumbnail }) {
  const { theme } = useTheme();
  const [activeTab, setActiveTab] = useState('2d'); // '2d' or '3d'

  // Get product image based on customization
  const getProductImage = () => {
    if (!product) return null;

    // Try to find variant with selected color/size
    if (product.variants && product.variants.length > 0) {
      if (customization.variant) {
        return product.variants.find((v) => v.id === customization.variant)?.imageUrl;
      }

      // Filter by color and size
      const variant = product.variants.find(
        (v) =>
          (!customization.color || v.color === customization.color) &&
          (!customization.size || v.size === customization.size)
      );
      return variant?.imageUrl || product.imageUrl;
    }

    return product.imageUrl;
  };

  return (
    <div className={`preview-panel theme-${theme}`}>
      {/* Tab Navigation */}
      <div className="preview-tabs">
        <button
          className={`preview-tab ${activeTab === '2d' ? 'active' : ''}`}
          onClick={() => setActiveTab('2d')}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <path d="m21 15-5-5L5 21" />
          </svg>
          2D Preview
        </button>
        <button
          className={`preview-tab ${activeTab === '3d' ? 'active' : ''}`}
          onClick={() => setActiveTab('3d')}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 2L2 7v10c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-10-5z" />
            <path d="M12 12m-4 0a4 4 0 1 1 8 0a4 4 0 1 1 -8 0" />
          </svg>
          3D Preview
        </button>
      </div>

      {/* Content */}
      <div className="preview-content">
        {activeTab === '2d' ? (
          <Preview2D
            product={product}
            designThumbnail={designThumbnail}
            productImage={getProductImage()}
            customization={customization}
          />
        ) : (
          <Preview3D
            product={product}
            designThumbnail={designThumbnail}
            productImage={getProductImage()}
            customization={customization}
          />
        )}
      </div>
    </div>
  );
}

/* 2D Preview Component */
function Preview2D({ product, designThumbnail, productImage, customization }) {
  return (
    <div className="preview-2d">
      <div className="preview-2d-container">
        {productImage ? (
          <div className="preview-2d-image">
            <img src={productImage} alt={product?.name} />

            {/* Overlay design if available */}
            {designThumbnail && (
              <div className="design-overlay">
                <img src={designThumbnail} alt="Design" />
              </div>
            )}

            {/* Color overlay */}
            {customization.color && (
              <div
                className="color-overlay"
                style={{
                  backgroundColor: customization.color,
                  opacity: 0.15,
                }}
              />
            )}
          </div>
        ) : (
          <div className="preview-placeholder">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <path d="m21 15-5-5L5 21" />
            </svg>
            <p>No image available</p>
          </div>
        )}
      </div>

      {/* Product Details */}
      <div className="preview-info">
        <h3>{product?.name}</h3>
        {customization.size && (
          <p className="variant-info">
            <span className="label">Size:</span> {customization.size}
          </p>
        )}
        {customization.color && (
          <div className="variant-info">
            <span className="label">Color:</span>
            <div className="color-indicator">
              <div
                className="color-swatch"
                style={{ backgroundColor: customization.color }}
              />
              <span>{customization.color}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* 3D Preview Component */
function Preview3D({ product, designThumbnail, productImage, customization }) {
  // Simple 3D preview using CSS 3D transforms (can be enhanced with Three.js)
  return (
    <div className="preview-3d">
      <div className="preview-3d-container">
        <div className="product-3d">
          {/* Front View */}
          <div className="product-face front">
            {productImage ? (
              <img src={productImage} alt={product?.name} />
            ) : (
              <div className="placeholder-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                </svg>
              </div>
            )}

            {/* Design overlay */}
            {designThumbnail && (
              <div className="design-overlay-3d">
                <img src={designThumbnail} alt="Design" />
              </div>
            )}
          </div>

          {/* Side View */}
          <div className="product-face side">
            <div
              className="product-side-color"
              style={{
                backgroundColor: customization.color || '#ffffff',
              }}
            />
          </div>
        </div>

        {/* Info Badge */}
        <div className="preview-3d-badge">
          <span className="badge-icon">⋯</span>
          <span className="badge-text">Rotate to view</span>
        </div>
      </div>

      {/* Product Details */}
      <div className="preview-info">
        <h3>{product?.name}</h3>
        {customization.shape && (
          <p className="variant-info">
            <span className="label">Shape:</span> {customization.shape}
          </p>
        )}
        {customization.size && (
          <p className="variant-info">
            <span className="label">Size:</span> {customization.size}
          </p>
        )}
      </div>
    </div>
  );
}

export default PreviewPanel2D3D;
