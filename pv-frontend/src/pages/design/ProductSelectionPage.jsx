import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { STUDIO_PRODUCTS, formatStudioPrice } from '../../data/studioCatalog';
import { fetchMarketplaceProduct } from '../../services/catalog';
import { ProductSilhouette } from '../../components/design/ProductSilhouettes';
import { ManualStudioWorkspace } from '../../components/design/ManualStudioWorkspace';
import { AIStudioWizard } from '../../components/design/AIStudioWizard';
import { useTheme } from '../../context/ThemeContext';
import Button from '../../components/common/Button';
import './ProductSelectionPage.css';

const MARKETPLACE_CATEGORY_MAP = {
  't-shirt': 't-shirt',
  tshirt: 't-shirt',
  't shirt': 't-shirt',
  hoodie: 'hoodie',
  watch: 'watch',
  'school bag': 'bag',
  schoolbag: 'bag',
  bag: 'bag',
};

function categoryFromName(name) {
  return MARKETPLACE_CATEGORY_MAP[String(name || '').trim().toLowerCase()] || null;
}

export default function ProductSelectionPage() {
  const { theme } = useTheme();
  const [searchParams, setSearchParams] = useSearchParams();

  // Step Management:
  // 1 = Select Product (T-shirt, Hoodie, Watch, Bag)
  // 2 = Select Type / Fit & Mode (Manual vs AI)
  // 3 = Studio Workspace (Manual Studio or AI Wizard)
  const initialProductId = searchParams.get('product') || 't-shirt';
  const initialTypeId = searchParams.get('type') || null;
  const initialMode = searchParams.get('mode') || null;
  const [marketplaceProductId] = useState(() => searchParams.get('productId'));

  // Saved design passed from My Designs (?designId=), resolved once on mount.
  const [savedDesign] = useState(() => {
    const designId = searchParams.get('designId');
    if (!designId) return null;
    try {
      const localDesigns = JSON.parse(localStorage.getItem('pv_saved_designs') || '[]');
      return localDesigns.find((d) => String(d.id) === String(designId)) || null;
    } catch (err) {
      console.error('Failed to open design from storage', err);
      return null;
    }
  });

  const savedCategory = savedDesign
    ? STUDIO_PRODUCTS.find(
        (p) =>
          p.id === savedDesign.productId ||
          p.name.toLowerCase() === (savedDesign.productName || '').toLowerCase(),
      ) || STUDIO_PRODUCTS[0]
    : null;
  const savedType = savedCategory
    ? savedCategory.types.find(
        (t) =>
          t.id === savedDesign.typeId ||
          t.name.toLowerCase() === (savedDesign.typeName || '').toLowerCase(),
      ) || savedCategory.types[0]
    : null;

  const [activeStep, setActiveStep] = useState(() => {
    if (savedDesign) return 3;
    if (initialMode && initialTypeId) return 3;
    if (initialTypeId) return 2;
    return 1;
  });

  const catalog = STUDIO_PRODUCTS;
  const [selectedProductId, setSelectedProductId] = useState(
    savedCategory ? savedCategory.id : initialProductId,
  );
  const [selectedTypeId, setSelectedTypeId] = useState(
    savedType ? savedType.id : initialTypeId,
  );

  const selectedProduct =
    catalog.find((p) => p.id === selectedProductId) || catalog[0];
  const selectedType =
    selectedProduct.types.find((t) => t.id === selectedTypeId) || selectedProduct.types[0];

  const [creationMode, setCreationMode] = useState(
    savedDesign ? 'manual' : initialMode || null,
  ); // 'manual' or 'ai'

  // Preselect the matching studio category for marketplace "Customize this
  // product" links (?productId=) without replacing the curated option lists.
  useEffect(() => {
    if (!marketplaceProductId) return undefined;

    const controller = new AbortController();
    fetchMarketplaceProduct(marketplaceProductId, { signal: controller.signal })
      .then((liveProduct) => {
        const categoryId = categoryFromName(liveProduct.categoryName);
        if (!categoryId) return;
        const category = STUDIO_PRODUCTS.find((p) => p.id === categoryId);
        if (!category) return;
        setSelectedProductId(category.id);
        setSelectedTypeId(category.types[0].id);
        setActiveStep(2);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [marketplaceProductId]);

  // Transferred AI artwork data to manual studio if user clicks "Open in Manual Studio"
  const [transferredArtwork, setTransferredArtwork] = useState(
    savedDesign
      ? savedDesign.thumbnailUrl || savedDesign.frontPreviewUrl || savedDesign.thumbnail
      : null,
  );
  const [transferredColor, setTransferredColor] = useState(savedDesign?.color || null);
  const [transferredSize, setTransferredSize] = useState(savedDesign?.size || 'L');

  // Sync state to URL search params
  useEffect(() => {
    const params = new URLSearchParams();
    if (selectedProduct) params.set('product', selectedProduct.id);
    if (selectedType) params.set('type', selectedType.id);
    if (creationMode) params.set('mode', creationMode);
    setSearchParams(params, { replace: true });
  }, [selectedProduct, selectedType, creationMode, setSearchParams]);

  // Handler: Select Category (Step 1 -> Step 2)
  const handleSelectProduct = (product) => {
    setSelectedProductId(product.id);
    setSelectedTypeId(product.types[0].id);
    setActiveStep(2);
  };

  // Handler: Select Sub-Type (Step 2)
  const handleSelectType = (type) => {
    setSelectedTypeId(type.id);
  };

  // Handler: Choose Mode (Step 2 -> Step 3)
  const handleSelectMode = (mode) => {
    setCreationMode(mode);
    setActiveStep(3);
  };

  // Handler: Transfer from AI Studio to Manual Studio
  const handleTransferToManualStudio = ({ artworkUrl, color, size }) => {
    setTransferredArtwork(artworkUrl);
    setTransferredColor(color);
    setTransferredSize(size);
    setCreationMode('manual');
    setActiveStep(3);
  };

  return (
    <div className={`product-selection-page theme-${theme}`}>
      <div className="product-selection-container">
        {/* ================= STEP 1: UPFRONT 4 PRODUCTS ================= */}
        {activeStep === 1 && (
          <section className="step-section step-1-section">
            <div className="selection-hero">
              <span className="hero-eyebrow">Design Studio &middot; Step 1</span>
              <h1>Choose Your Base Product</h1>
              <p>Pick one of the 4 customizable products to begin creating your design.</p>
            </div>

            <div className="upfront-products-grid">
              {catalog.map((prod) => (
                <div
                  key={prod.id}
                  className={`upfront-product-card ${selectedProduct?.id === prod.id ? 'is-selected' : ''}`}
                  onClick={() => handleSelectProduct(prod)}
                >
                  <div className="card-top-badge">
                    <span className="badge-text">{prod.badge}</span>
                  </div>

                  <div className="card-visual-area">
                    <div className="card-silhouette-preview">
                      <ProductSilhouette
                        categoryId={prod.id}
                        typeId={prod.types[0].silhouette || prod.types[0].id}
                        color={prod.types[0].defaultColor}
                      />
                    </div>
                    <span className="card-emoji-icon">{prod.icon}</span>
                  </div>

                  <div className="card-body">
                    <h2 className="product-title">{prod.name}</h2>
                    <p className="product-tagline">{prod.tagline}</p>
                    <p className="product-desc">{prod.description}</p>

                    <div className="product-varieties-pills">
                      {prod.types.slice(0, 3).map((t) => (
                        <span key={t.id} className="variety-pill">
                          {t.tag}
                        </span>
                      ))}
                      {prod.types.length > 3 && (
                        <span className="variety-pill more">+{prod.types.length - 3} more</span>
                      )}
                    </div>

                    <div className="card-footer-row">
                      <div className="product-price">
                        <span className="price-from">From</span>
                        <strong>{formatStudioPrice(prod.basePrice, prod.currency)}</strong>
                      </div>
                      <button className="select-action-btn">
                        Customize &rarr;
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ================= STEP 2: PRODUCT TYPES & MODE SELECTION ================= */}
        {activeStep === 2 && (
          <section className="step-section step-2-section">
            <div className="step-top-nav">
              <Button variant="ghost" size="sm" onClick={() => setActiveStep(1)}>
                &larr; Back to Products
              </Button>
              <div className="chosen-product-badge">
                You chose: <strong>{selectedProduct.icon} {selectedProduct.name}</strong>
              </div>
            </div>

            <div className="section-header-block">
              <span className="hero-eyebrow">Step 2: Style & Creation Mode</span>
              <h2>Select What Kind of {selectedProduct.name} You Want</h2>
              <p>Choose the specific cut, sleeve style, or model for your customization:</p>
            </div>

            {/* Product Types Grid */}
            <div
              className={`product-types-grid ${selectedProduct.types.length === 4 ? 'cols-2' : ''}`}
            >
              {selectedProduct.types.map((type) => (
                <div
                  key={type.id}
                  className={`type-selection-card ${selectedType?.id === type.id ? 'is-active' : ''}`}
                  onClick={() => handleSelectType(type)}
                >
                  <div className="type-card-silhouette">
                    <ProductSilhouette
                      categoryId={selectedProduct.id}
                      typeId={type.silhouette || type.id}
                      color={type.defaultColor}
                    />
                  </div>

                  <div className="type-card-info">
                    <div className="type-header-row">
                      <h3>{type.name}</h3>
                      <span className="type-tag">{type.tag}</span>
                    </div>
                    <p className="type-desc">{type.description}</p>
                    <div className="type-meta-row">
                      <span className="type-fit">{type.fit}</span>
                      <strong className="type-price">
                        {formatStudioPrice(type.basePrice, type.currency)}
                      </strong>
                    </div>
                  </div>

                  <div className="type-check-indicator">
                    {selectedType?.id === type.id ? '✓ Selected' : 'Select'}
                  </div>
                </div>
              ))}
            </div>

            {/* Mode of Creation: Manually vs AI */}
            <div className="mode-selection-container">
              <div className="mode-selection-header">
                <h3>Select Mode of Creation</h3>
                <p>Choose how you would like to design your custom {selectedType.name}:</p>
              </div>

              <div className="creation-modes-grid">
                {/* Mode A: Manually */}
                <div
                  className={`mode-card manual-mode-card ${creationMode === 'manual' ? 'is-selected' : ''}`}
                  onClick={() => handleSelectMode('manual')}
                >
                  <div className="mode-card-icon">🎨</div>
                  <div className="mode-card-content">
                    <span className="mode-badge">Direct Studio</span>
                    <h4>Design Manually</h4>
                    <p>
                      Full 2D & 3D design studio with interactive canvas, garment color palettes, sizes, custom text, image upload, stickers, and printable layout.
                    </p>
                    <ul className="mode-features-list">
                      <li>✓ 3D / 2D View interactive toggling</li>
                      <li>✓ Color swatch picker & custom hex shades</li>
                      <li>✓ XS through 3XL size selection</li>
                      <li>✓ Print specs & save mockup</li>
                    </ul>
                  </div>
                  <button className="mode-action-btn">
                    Open Manual Studio &rarr;
                  </button>
                </div>

                {/* Mode B: AI */}
                <div
                  className={`mode-card ai-mode-card ${creationMode === 'ai' ? 'is-selected' : ''}`}
                  onClick={() => handleSelectMode('ai')}
                >
                  <div className="mode-card-icon">✨</div>
                  <div className="mode-card-content">
                    <span className="mode-badge ai">AI Powered</span>
                    <h4>Create with AI</h4>
                    <p>
                      Answer a bunch of questions regarding your preferred aesthetic, mood, color palette, and theme, and let AI generate artwork for your {selectedType.name}.
                    </p>
                    <ul className="mode-features-list">
                      <li>✓ Interactive style & aesthetic questionnaire</li>
                      <li>✓ Curated theme & color palette wizard</li>
                      <li>✓ Instant high-res generative vector artwork</li>
                      <li>✓ Real-time 2D / 3D model visualization</li>
                    </ul>
                  </div>
                  <button className="mode-action-btn ai-btn">
                    Launch AI Wizard &rarr;
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ================= STEP 3: STUDIO WORKSPACE ================= */}
        {activeStep === 3 && (
          <section className="step-section step-3-section">
            {creationMode === 'ai' ? (
              <AIStudioWizard
                product={selectedProduct}
                selectedType={selectedType}
                onOpenInManualStudio={handleTransferToManualStudio}
                onSaveDesign={({ name, artworkUrl, color, size }) => {
                  const local = JSON.parse(localStorage.getItem('pv_saved_designs') || '[]');
                  local.unshift({
                    id: Date.now(),
                    name,
                    productName: selectedProduct.name,
                    typeName: selectedType.name,
                    color,
                    size,
                    thumbnail: artworkUrl,
                    createdAt: new Date().toISOString(),
                  });
                  localStorage.setItem('pv_saved_designs', JSON.stringify(local));
                  alert('Design saved to My Designs!');
                }}
                onOrderDesign={({ product, selectedType, color, size }) => {
                  alert(`Order started for ${product.name} (${selectedType.name}) in ${color}, Size ${size}`);
                }}
                onBackToSelection={() => setActiveStep(2)}
              />
            ) : (
              <ManualStudioWorkspace
                product={selectedProduct}
                selectedType={selectedType}
                initialArtworkUrl={transferredArtwork}
                initialColor={transferredColor}
                initialSize={transferredSize}
                onBackToSelection={() => setActiveStep(2)}
              />
            )}
          </section>
        )}
      </div>
    </div>
  );
}
