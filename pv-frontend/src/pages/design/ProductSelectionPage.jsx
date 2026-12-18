import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { STUDIO_PRODUCTS, formatStudioPrice } from '../../data/studioCatalog';
import { productMatchesStudioType, studioCategoryForDesign, studioTypeForDesign } from '../../utils/studioProductMatch';
import { fetchMarketplaceProduct, fetchMarketplaceProducts } from '../../services/catalog';
import { ProductSilhouette } from '../../components/design/ProductSilhouettes';
import { ManualStudioWorkspace } from '../../components/design/ManualStudioWorkspace';
import { AIStudioWizard } from '../../components/design/AIStudioWizard';
import { useTheme } from '../../context/ThemeContext';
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
  const stepHeadingRef = useRef(null);
  const productChosenRef = useRef(false);
  const aiSavedIdRef = useRef(null);

  // Step Management:
  // 1 = Select Product (T-shirt, Hoodie, Watch, Bag)
  // 2 = Select Type / Fit & Mode (Manual vs AI)
  // 3 = Studio Workspace (Manual Studio or AI Wizard)
  const initialProductId = searchParams.get('product') || 't-shirt';
  const initialTypeId = searchParams.get('type') || null;
  const initialMode = searchParams.get('mode') || null;
  const [marketplaceProductId] = useState(() => searchParams.get('productId'));
  const [linkedMarketplaceProductId, setLinkedMarketplaceProductId] = useState(marketplaceProductId);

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

  const savedCategory = savedDesign ? studioCategoryForDesign(savedDesign) || STUDIO_PRODUCTS[0] : null;
  const savedType = savedCategory
    ? studioTypeForDesign(savedDesign) || savedCategory.types[0]
    : null;

  const [activeStep, setActiveStep] = useState(() => {
    if (savedDesign) return 3;
    if (initialMode && initialTypeId) return 3;
    if (initialTypeId) return 2;
    return 1;
  });
  const previousStepRef = useRef(activeStep);

  useLayoutEffect(() => {
    if (previousStepRef.current === activeStep) return;
    previousStepRef.current = activeStep;
    stepHeadingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [activeStep]);

  const [marketProducts, setMarketProducts] = useState([]);
  useEffect(() => {
    const controller = new AbortController();
    fetchMarketplaceProducts({ signal: controller.signal })
      .then(items => { if (!controller.signal.aborted) setMarketProducts(items); })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  const catalog = useMemo(() => STUDIO_PRODUCTS.map(category => {
    const matches = marketProducts.filter(item =>
      (item.categoryName || '').toLowerCase().replace(/[^a-z0-9]/g, '') ===
      category.name.toLowerCase().replace(/[^a-z0-9]/g, ''));
    const types = category.types.map(type => {
      const product = matches.find(item => item.id === Number(linkedMarketplaceProductId) &&
        productMatchesStudioType(item, type.id)) || matches.find(item =>
        productMatchesStudioType(item, type.id));
      const prices = product?.variants?.map(variant => Number(variant.price))
        .filter(price => Number.isFinite(price) && price > 0) || [];
      return {
        ...type,
        basePrice: product ? Math.min(...(prices.length ? prices : [Number(product.basePrice)])) : null,
        currency: 'INR',
        catalogProductId: product?.id ?? null,
      };
    });
    return { ...category, types, currency: 'INR' };
  }), [marketProducts, linkedMarketplaceProductId]);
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
        if (productChosenRef.current) return;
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
  const [editingSavedDesign, setEditingSavedDesign] = useState(Boolean(savedDesign));

  // Sync state to URL search params
  useEffect(() => {
    const params = new URLSearchParams();
    if (activeStep > 1) {
      params.set('product', selectedProduct.id);
      params.set('type', selectedType.id);
    }
    if (activeStep === 3) {
      params.set('mode', creationMode || 'manual');
      if (editingSavedDesign) params.set('designId', savedDesign.id);
    }
    if (activeStep === 1 && searchParams.has('productId')) return;
    if (searchParams.toString() !== params.toString()) {
      setSearchParams(params, { replace: true, preventScrollReset: true });
    }
  }, [activeStep, selectedProduct, selectedType, creationMode, editingSavedDesign, savedDesign, searchParams, setSearchParams]);

  // Handler: Select Category (Step 1 -> Step 2)
  const handleSelectProduct = (product) => {
    productChosenRef.current = true;
    setLinkedMarketplaceProductId(null);
    setTransferredArtwork(null);
    setTransferredColor(null);
    setTransferredSize('L');
    setEditingSavedDesign(false);
    setSelectedProductId(product.id);
    setSelectedTypeId(product.types[0].id);
    setActiveStep(2);
  };

  // Handler: Select Sub-Type (Step 2)
  const handleSelectType = (type) => {
    if (type.id !== selectedType.id) {
      setLinkedMarketplaceProductId(null);
      setTransferredArtwork(null);
      setTransferredColor(null);
      setTransferredSize('L');
      setEditingSavedDesign(false);
    }
    setSelectedTypeId(type.id);
  };

  // Handler: Choose Mode (Step 2 -> Step 3)
  const handleSelectMode = (mode) => {
    if (mode === 'ai') setEditingSavedDesign(false);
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
        {activeStep < 3 && (
          <nav className="studio-progress" aria-label="Design steps">
            <div className="studio-progress-steps">
              <button type="button" onClick={() => setActiveStep(1)} aria-current={activeStep === 1 ? 'step' : undefined}>
                <span>{activeStep === 1 ? '1' : '✓'}</span> Product
              </button>
              <span className="studio-progress-divider" aria-hidden="true" />
              <span className="studio-progress-label" aria-current={activeStep === 2 ? 'step' : undefined}>
                <span>2</span> Style &amp; tools
              </span>
              <span className="studio-progress-divider" aria-hidden="true" />
              <span className="studio-progress-label"><span>3</span> Workspace</span>
            </div>
            <Link className="studio-designs-link" to="/my-designs">My designs <span aria-hidden="true">↗</span></Link>
          </nav>
        )}

        {activeStep === 1 && (
          <section className="studio-picker" aria-labelledby="studio-title">
            <header className="selection-hero">
              <div className="selection-hero-copy">
                <span className="studio-kicker"><span aria-hidden="true">✦</span> Design Studio</span>
                <h1 id="studio-title" ref={stepHeadingRef} tabIndex={-1}>Make it <em>yours.</em></h1>
                <p>Choose a product, add your own artwork, and see your design come together.</p>
                <a href="#studio-products" className="studio-hero-link">Explore products <span aria-hidden="true">↓</span></a>
              </div>
              <div className="studio-hero-art" aria-hidden="true">
                <span className="studio-hero-orbit studio-hero-orbit--outer" />
                <span className="studio-hero-orbit studio-hero-orbit--inner" />
                <span className="studio-hero-spark studio-hero-spark--large">✳</span>
                <span className="studio-hero-spark studio-hero-spark--small">✦</span>
                <div className="studio-hero-shirt">
                  <ProductSilhouette categoryId="t-shirt" typeId="half-sleeve" color="#1e293b" />
                  <span className="studio-hero-print">✳</span>
                </div>
              </div>
            </header>

            <div className="studio-section-heading" id="studio-products">
              <div>
                <h2>Choose a base product</h2>
                <p>Pick a starting point for your design.</p>
              </div>
              <span>{catalog.length} products</span>
            </div>
            <div className="upfront-products-grid">
              {catalog.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className="upfront-product-card"
                  onClick={() => handleSelectProduct(item)}
                >
                  <span className="card-visual-area" aria-hidden="true">
                      <span className={`card-silhouette-preview ${item.id === 'bag' ? 'card-silhouette-preview--bag' : ''}`}>
                      <ProductSilhouette
                        categoryId={item.id}
                        typeId={item.types[0].silhouette || item.types[0].id}
                        color={item.types[0].defaultColor}
                      />
                    </span>
                  </span>
                  <span className="card-body">
                    <span className="card-copy">
                      <strong>{item.name}</strong>
                      <span>{item.types.length} styles · {item.types.some(type => type.basePrice != null)
                        ? `From ${formatStudioPrice(Math.min(...item.types.filter(type => type.basePrice != null).map(type => type.basePrice)), item.currency)}`
                        : 'Price at checkout'}</span>
                    </span>
                    <span className="studio-card-arrow" aria-hidden="true">↗</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {activeStep === 2 && (
          <section className="studio-configuration" aria-labelledby="studio-style-title">
            <div className="studio-section-heading studio-section-heading--configuration">
              <div>
                <h1 id="studio-style-title" ref={stepHeadingRef} tabIndex={-1}>Set up your {selectedProduct.name.toLowerCase()}</h1>
                <p>Choose a style, then pick how you want to create.</p>
              </div>
              <button type="button" className="studio-back-link" onClick={() => setActiveStep(1)}>← Change product</button>
            </div>

            <div className="studio-configuration-grid">
              <div className="studio-style-panel">
                <h2>Product style</h2>
                <div className="product-types-grid" role="group" aria-label="Product style">
                  {selectedProduct.types.map((type) => (
                    <button
                      type="button"
                      key={type.id}
                      className="type-selection-card"
                      aria-pressed={selectedType.id === type.id}
                      onClick={() => handleSelectType(type)}
                    >
                      <span className="type-card-silhouette" aria-hidden="true">
                        <ProductSilhouette
                          categoryId={selectedProduct.id}
                          typeId={type.silhouette || type.id}
                          color={type.defaultColor}
                        />
                      </span>
                      <span className="type-card-info">
                        <strong>{type.name}</strong>
                        <span>{type.fit} · {formatStudioPrice(type.basePrice, type.currency)}</span>
                      </span>
                      <span className="type-check-indicator" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="studio-mode-panel">
                <div className="studio-style-summary">
                  <strong>{selectedType.name}</strong>
                  <p>{selectedType.description}</p>
                </div>

                <div className="studio-mode-options">
                  <h2>Creation method</h2>
                  <button type="button" className="mode-card mode-card--manual" onClick={() => handleSelectMode('manual')}>
                    <span className="studio-mode-icon" aria-hidden="true">✎</span>
                    <span><strong>Design manually</strong><small>Add text, stickers, or your own artwork.</small></span>
                    <span className="studio-mode-arrow" aria-hidden="true">→</span>
                  </button>
                  <button type="button" className="mode-card" onClick={() => handleSelectMode('ai')}>
                    <span className="studio-mode-icon" aria-hidden="true">✦</span>
                    <span><strong>Guided artwork</strong><small>Choose a style and palette to make a starter graphic.</small></span>
                    <span className="studio-mode-arrow" aria-hidden="true">→</span>
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ================= STEP 3: STUDIO WORKSPACE ================= */}
        {activeStep === 3 && (
          <section className="step-3-section" ref={stepHeadingRef} tabIndex={-1} aria-label="Design workspace">
            {creationMode === 'ai' ? (
              <AIStudioWizard
                product={selectedProduct}
                selectedType={selectedType}
                onOpenInManualStudio={handleTransferToManualStudio}
                onSaveDesign={({ name, artworkUrl, color, size }) => {
                  const local = JSON.parse(localStorage.getItem('pv_saved_designs') || '[]');
                  if (local.some(item => String(item.id) !== String(aiSavedIdRef.current) &&
                    item.name?.trim().toLowerCase() === name.toLowerCase())) {
                    return 'That name is already used. Open the existing design to update it.';
                  }
                  const id = aiSavedIdRef.current || Date.now();
                  aiSavedIdRef.current = id;
                  const previous = local.find(item => String(item.id) === String(id));
                  localStorage.setItem('pv_saved_designs', JSON.stringify([{
                    id,
                    name,
                    categoryId: selectedProduct.id,
                    typeId: selectedType.id,
                    productName: selectedProduct.name,
                    typeName: selectedType.name,
                    color,
                    size,
                    thumbnail: artworkUrl,
                    frontPreviewUrl: artworkUrl,
                    createdAt: previous?.createdAt || new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                  }, ...local.filter(item => String(item.id) !== String(id))]));
                  alert('Design saved to My Designs!');
                  return '';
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
                initialSavedDesign={editingSavedDesign ? savedDesign : null}
                onBackToSelection={() => setActiveStep(2)}
              />
            )}
          </section>
        )}
      </div>
    </div>
  );
}
