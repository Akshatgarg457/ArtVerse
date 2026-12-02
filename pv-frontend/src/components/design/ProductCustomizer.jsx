import { useState } from 'react';
import './ProductCustomizer.css';

function ProductCustomizer({ product, customization, onCustomizationChange, onTogglePanel }) {
  const [expandedSection, setExpandedSection] = useState('variants');

  const handleColorChange = (color) => {
    onCustomizationChange({ ...customization, color });
  };

  const handleSizeChange = (size) => {
    onCustomizationChange({ ...customization, size });
  };

  const handleVariantChange = (variantId) => {
    const variant = product.variants?.find((v) => v.id === variantId);
    onCustomizationChange({
      ...customization,
      variant: variantId,
      color: variant?.color || customization.color,
      size: variant?.size || customization.size,
    });
  };

  const handleShapeChange = (shape) => {
    onCustomizationChange({ ...customization, shape });
  };

  // Extract unique colors and sizes
  const colors = [...new Set(product.variants?.map((v) => v.color) || [])];
  const sizes = [...new Set(product.variants?.map((v) => v.size) || [])];
  const shapes = ['standard', 'slim', 'oversized', 'fitted'];

  return (
    <div className="product-customizer">
      {/* Header */}
      <div className="customizer-header">
        <h3>Customize</h3>
        <button className="close-btn" onClick={onTogglePanel} title="Collapse">
          ×
        </button>
      </div>

      {/* Content */}
      <div className="customizer-content">
        {/* Variants Section */}
        {product.variants && product.variants.length > 0 && (
          <div className="customizer-section">
            <button
              className="section-header"
              onClick={() =>
                setExpandedSection(expandedSection === 'variants' ? null : 'variants')
              }
            >
              <span>Variants</span>
              <span className="section-toggle">
                {expandedSection === 'variants' ? '▼' : '▶'}
              </span>
            </button>

            {expandedSection === 'variants' && (
              <div className="section-content">
                <div className="variants-grid">
                  {product.variants.map((variant) => (
                    <div
                      key={variant.id}
                      className={`variant-chip ${
                        customization.variant === variant.id ? 'active' : ''
                      }`}
                      onClick={() => handleVariantChange(variant.id)}
                    >
                      {variant.color && (
                        <div
                          className="variant-color-swatch"
                          style={{ backgroundColor: variant.color }}
                        />
                      )}
                      <span className="variant-label">
                        {variant.color && variant.size
                          ? `${variant.color} / ${variant.size}`
                          : variant.color || variant.size || 'Variant'}
                      </span>
                      <span className="variant-stock">
                        {variant.stock > 0 ? '✓' : '○'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Colors Section */}
        {colors.length > 0 && (
          <div className="customizer-section">
            <button
              className="section-header"
              onClick={() =>
                setExpandedSection(expandedSection === 'colors' ? null : 'colors')
              }
            >
              <span>Colors</span>
              <span className="section-toggle">
                {expandedSection === 'colors' ? '▼' : '▶'}
              </span>
            </button>

            {expandedSection === 'colors' && (
              <div className="section-content">
                <div className="color-grid">
                  {colors.map((color) => (
                    <button
                      key={color}
                      className={`color-option ${
                        customization.color === color ? 'active' : ''
                      }`}
                      onClick={() => handleColorChange(color)}
                      title={color}
                    >
                      <div
                        className="color-dot"
                        style={{ backgroundColor: color }}
                      />
                      <span className="color-name">{color}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Sizes Section */}
        {sizes.length > 0 && (
          <div className="customizer-section">
            <button
              className="section-header"
              onClick={() =>
                setExpandedSection(expandedSection === 'sizes' ? null : 'sizes')
              }
            >
              <span>Sizes</span>
              <span className="section-toggle">
                {expandedSection === 'sizes' ? '▼' : '▶'}
              </span>
            </button>

            {expandedSection === 'sizes' && (
              <div className="section-content">
                <div className="size-grid">
                  {sizes.map((size) => (
                    <button
                      key={size}
                      className={`size-option ${
                        customization.size === size ? 'active' : ''
                      }`}
                      onClick={() => handleSizeChange(size)}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Shape Section */}
        <div className="customizer-section">
          <button
            className="section-header"
            onClick={() =>
              setExpandedSection(expandedSection === 'shape' ? null : 'shape')
            }
          >
            <span>Shape/Fit</span>
            <span className="section-toggle">
              {expandedSection === 'shape' ? '▼' : '▶'}
            </span>
          </button>

          {expandedSection === 'shape' && (
            <div className="section-content">
              <div className="shape-options">
                {shapes.map((shape) => (
                  <button
                    key={shape}
                    className={`shape-option ${
                      customization.shape === shape ? 'active' : ''
                    }`}
                    onClick={() => handleShapeChange(shape)}
                  >
                    <span className="shape-icon">
                      {shape === 'standard' && '■'}
                      {shape === 'slim' && '▪'}
                      {shape === 'oversized' && '█'}
                      {shape === 'fitted' && '◉'}
                    </span>
                    <span className="shape-name">{shape}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Additional Options */}
        <div className="customizer-section">
          <button
            className="section-header"
            onClick={() =>
              setExpandedSection(
                expandedSection === 'additional' ? null : 'additional'
              )
            }
          >
            <span>Additional Options</span>
            <span className="section-toggle">
              {expandedSection === 'additional' ? '▼' : '▶'}
            </span>
          </button>

          {expandedSection === 'additional' && (
            <div className="section-content">
              <label className="option-checkbox">
                <input type="checkbox" />
                <span>Add texture</span>
              </label>
              <label className="option-checkbox">
                <input type="checkbox" />
                <span>Premium finish</span>
              </label>
              <label className="option-checkbox">
                <input type="checkbox" />
                <span>Express shipping</span>
              </label>
            </div>
          )}
        </div>
      </div>

      {/* Summary */}
      <div className="customizer-summary">
        <div className="summary-item">
          <span className="label">Product:</span>
          <span className="value">{product.name}</span>
        </div>
        {customization.color && (
          <div className="summary-item">
            <span className="label">Color:</span>
            <div className="color-badge">
              <div
                className="color-swatch"
                style={{ backgroundColor: customization.color }}
              />
              <span>{customization.color}</span>
            </div>
          </div>
        )}
        {customization.size && (
          <div className="summary-item">
            <span className="label">Size:</span>
            <span className="value">{customization.size}</span>
          </div>
        )}
        {customization.shape && (
          <div className="summary-item">
            <span className="label">Fit:</span>
            <span className="value">{customization.shape}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default ProductCustomizer;
