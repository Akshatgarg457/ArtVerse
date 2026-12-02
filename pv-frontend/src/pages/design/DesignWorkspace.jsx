import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Button from '../../components/common/Button';
import DesignCanvas from '../../components/design/DesignCanvas';
import ProductPreview3D from '../../components/design/ProductPreview3D';
import StudioMenubar from '../../components/design/StudioMenubar';
import { TEMPLATES } from '../../components/design/designTools';
import { useAuth } from '../../context/AuthContext';
import useUnsavedChangesWarning from '../../hooks/useUnsavedChangesWarning';
import {
  fetchMarketplaceProduct,
  fetchMarketplaceProducts,
  fetchMarketplaceVariants,
} from '../../services/catalog';
import {
  createDesign,
  makeDesignPrivate,
  publishDesign,
  updateDesign,
} from '../../services/designs';
import { getApiErrorMessage, getApiFieldErrors } from '../../utils/apiError';
import AiDesignGenerator from '../../components/ai/AiDesignGenerator';
import {
  DESIGN_DATA_MAX_LENGTH,
  DESIGN_NAME_MAX_LENGTH,
  getColorHex,
  prepareImageFile,
  prepareImageUrl,
  serializeDesignData,
} from '../../utils/designData';
import { formatPrice } from '../../utils/format';
import { convertImageUrlToDataUrl } from '../../utils/imageData';

function parseProductId(value) {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function normalizeColor(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function VisibilityBadge({ visibility, saved }) {
  if (!saved) {
    return <span className="cm-studio__visibility is-new">Not saved yet</span>;
  }

  if (visibility === 'COMMUNITY') {
    return <span className="cm-studio__visibility is-public">Community</span>;
  }
  if (visibility === 'PRIVATE') {
    return <span className="cm-studio__visibility is-private">Private</span>;
  }
  return <span className="cm-studio__visibility">{visibility || 'Unknown'}</span>;
}

function DesignWorkspace({ initialDesign, initialCanvasJson, initialMeta, initialProductId }) {
  const { logout } = useAuth();
  const [, setSearchParams] = useSearchParams();
  const canvasRef = useRef(null);
  const aiStudioRef = useRef(null);

  const [design, setDesign] = useState(initialDesign ?? null);
  const [name, setName] = useState(initialDesign?.name ?? '');
  const [selectedProductId, setSelectedProductId] = useState(
    initialDesign?.productId ?? initialProductId ?? null,
  );
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [savedVariantId, setSavedVariantId] = useState(initialMeta?.variantId ?? null);
  const [placement, setPlacement] = useState(initialMeta?.placement === 'back' ? 'back' : 'front');
  const [savedPlacement, setSavedPlacement] = useState(
    initialMeta?.placement === 'back' ? 'back' : 'front',
  );
  const [canvasDirty, setCanvasDirty] = useState(false);
  const [studioView, setStudioView] = useState('2d');
  const [artwork, setArtwork] = useState({ url: null, objectCount: 0 });

  const [fieldErrors, setFieldErrors] = useState({});
  const [saveError, setSaveError] = useState('');
  const [saveMessage, setSaveMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [visibilityBusy, setVisibilityBusy] = useState(false);

  const [textDraft, setTextDraft] = useState('');
  const [textSize, setTextSize] = useState(40);
  const [textColor, setTextColor] = useState('#12211f');
  const [textError, setTextError] = useState('');
  const [imageError, setImageError] = useState('');
  const [addingImage, setAddingImage] = useState(false);
  const [toolsError, setToolsError] = useState('');
  const [menuError, setMenuError] = useState('');

  const [productsKey, setProductsKey] = useState(0);
  const [productsState, setProductsState] = useState({
    key: null,
    products: [],
    error: '',
  });
  const [productReloadKey, setProductReloadKey] = useState(0);
  const [detailsState, setDetailsState] = useState({
    key: 'none',
    product: null,
    variants: [],
    error: '',
    variantsError: '',
    notFound: false,
  });

  const needsProductList = !initialDesign;
  const productsLoading = needsProductList && productsState.key !== productsKey;
  const products = productsState.products;

  useEffect(() => {
    if (!needsProductList) return undefined;

    const controller = new AbortController();

    fetchMarketplaceProducts({ signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setProductsState({
          key: productsKey,
          products: Array.isArray(data) ? data : [],
          error: '',
        });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setProductsState({
          key: productsKey,
          products: [],
          error: getApiErrorMessage(error),
        });
      });

    return () => controller.abort();
  }, [needsProductList, productsKey]);

  const productRequestKey =
    selectedProductId == null ? 'none' : `${selectedProductId}:${productReloadKey}`;

  useEffect(() => {
    if (selectedProductId == null) return undefined;

    const controller = new AbortController();
    const key = `${selectedProductId}:${productReloadKey}`;

    Promise.allSettled([
      fetchMarketplaceProduct(selectedProductId, { signal: controller.signal }),
      fetchMarketplaceVariants(selectedProductId, { signal: controller.signal }),
    ]).then(([productResult, variantsResult]) => {
      if (controller.signal.aborted) return;

      if (productResult.status === 'rejected') {
        setDetailsState({
          key,
          product: null,
          variants: [],
          error: getApiErrorMessage(productResult.reason),
          variantsError: '',
          notFound: productResult.reason?.response?.status === 404,
        });
        return;
      }

      setDetailsState({
        key,
        product: productResult.value,
        variants:
          variantsResult.status === 'fulfilled' && Array.isArray(variantsResult.value)
            ? variantsResult.value
            : [],
        error: '',
        variantsError:
          variantsResult.status === 'rejected'
            ? getApiErrorMessage(variantsResult.reason)
            : '',
        notFound: false,
      });
    });

    return () => controller.abort();
  }, [selectedProductId, productReloadKey]);

  const detailsReady = selectedProductId != null && detailsState.key === productRequestKey;
  const isProductLoading = selectedProductId != null && !detailsReady;
  const product = detailsReady ? detailsState.product : null;
  const variants = detailsReady ? detailsState.variants : [];

  const metaColorMatch = initialMeta?.variantColor
    ? variants.find(
        (variant) => normalizeColor(variant.color) === normalizeColor(initialMeta.variantColor),
      )
    : null;
  const defaultVariantId = metaColorMatch?.id ?? variants[0]?.id ?? null;
  const baselineVariantId = design
    ? savedVariantId ?? defaultVariantId
    : defaultVariantId;
  const effectiveVariantId = selectedVariantId ?? baselineVariantId;
  const selectedVariant =
    variants.find((variant) => variant.id === effectiveVariantId) ?? null;

  const colorOptions = [];
  const seenColors = new Set();
  variants.forEach((variant) => {
    const color = typeof variant.color === 'string' ? variant.color.trim() : '';
    const key = color.toLowerCase();
    if (!color || seenColors.has(key)) return;
    seenColors.add(key);
    colorOptions.push({
      key,
      color,
      hex: getColorHex(color),
      variantId: variant.id,
    });
  });

  const selectedColorKey = normalizeColor(selectedVariant?.color);
  const previewColorHex = getColorHex(selectedVariant?.color);
  const baselineName = design?.name ?? '';
  const metaDirty =
    name.trim() !== baselineName ||
    effectiveVariantId !== baselineVariantId ||
    placement !== savedPlacement;
  const isDirty = canvasDirty || metaDirty;

  useUnsavedChangesWarning(isDirty);

  const handleCanvasDirtyChange = useCallback((dirty) => {
    setCanvasDirty(dirty);
    if (dirty) {
      setSaveMessage('');
      setSaveError('');
    }
  }, []);

  const handleNameChange = (event) => {
    setName(event.target.value);
    setFieldErrors((current) => ({ ...current, name: undefined }));
    setSaveMessage('');
    setSaveError('');
  };

  const handleProductChange = (event) => {
    const nextProductId = parseProductId(event.target.value);
    setSelectedProductId(nextProductId);
    setSelectedVariantId(null);
    setSavedVariantId(null);
    setFieldErrors((current) => ({ ...current, product: undefined }));
    setSaveError('');
    setSaveMessage('');
  };

  const handleTextSubmit = (event) => {
    event.preventDefault();
    const text = textDraft.trim();
    if (!text) {
      setTextError('Enter the text you want to add.');
      return;
    }

    setTextError('');
    try {
      canvasRef.current?.addText({
        text,
        fontSize: textSize,
        color: textColor,
      });
      setTextDraft('');
    } catch (error) {
      setTextError(error.message || 'The text could not be added to the canvas.');
    }
  };

  const handleImageChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setImageError('');
    setAddingImage(true);
    try {
      const prepared = await prepareImageFile(file);
      await canvasRef.current?.addImage({
        dataUrl: prepared.dataUrl,
        label: file.name,
      });
    } catch (error) {
      setImageError(error.message || 'The image could not be added.');
    } finally {
      setAddingImage(false);
    }
  };

  const handleAiArtwork = async (url, { isSample } = {}) => {
    let dataUrl;
    if (url.startsWith('data:')) {
      dataUrl = url;
    } else if (isSample) {
      dataUrl = await convertImageUrlToDataUrl(url);
    } else {
      const prepared = await prepareImageUrl(url);
      dataUrl = prepared.dataUrl;
    }

    await canvasRef.current?.addImage({
      dataUrl,
      label: isSample ? 'Demo sample image' : 'AI artwork',
    });
  };

  const handleArtworkChange = useCallback((url, info) => {
    setArtwork({ url, objectCount: info?.objectCount ?? 0 });
  }, []);

  const handlePlacementChange = (nextPlacement) => {
    setPlacement(nextPlacement === 'back' ? 'back' : 'front');
    setSaveMessage('');
    setSaveError('');
  };

  const handleColorSelect = (variantId) => {
    setSelectedVariantId(variantId);
    setSaveMessage('');
    setSaveError('');
  };

  const handleAddShape = (shape) => {
    setToolsError('');
    try {
      canvasRef.current?.addShape(shape);
    } catch (error) {
      setToolsError(error.message || 'The shape could not be added to the canvas.');
    }
  };

  const handleAddTemplate = (templateId) => {
    setToolsError('');
    try {
      canvasRef.current?.addTemplate(templateId);
    } catch (error) {
      setToolsError(error.message || 'The template could not be added to the canvas.');
    }
  };

  const runCanvasCommand = (action) => {
    setMenuError('');
    setStudioView('2d');
    window.setTimeout(() => {
      try {
        action();
      } catch (error) {
        setMenuError(error.message || 'That action is unavailable right now.');
      }
    }, 0);
  };

  const handleNewDesign = () => {
    if (saving || visibilityBusy) return;
    if (isDirty && !window.confirm('Start a new design? Unsaved changes will be lost.')) return;

    setMenuError('');
    setDesign(null);
    setName('');
    setSelectedProductId(null);
    setSelectedVariantId(null);
    setSavedVariantId(null);
    setPlacement('front');
    setSavedPlacement('front');
    setFieldErrors({});
    setSaveError('');
    setSaveMessage('');
    setTextError('');
    setImageError('');
    setToolsError('');

    const nextParams = new URLSearchParams(window.location.search);
    nextParams.delete('designId');
    nextParams.delete('productId');
    setSearchParams(nextParams, { replace: true });

    runCanvasCommand(() => canvasRef.current?.clearAll());
  };

  const handleExport = () => {
    if (saving || visibilityBusy) return;
    setMenuError('');

    if (artwork.objectCount === 0) {
      setMenuError('Add artwork to the print area before exporting.');
      setStudioView('2d');
      return;
    }

    const dataUrl = canvasRef.current?.getArtworkDataUrl();
    if (!dataUrl) {
      setMenuError('The canvas is not ready. Reload the page and try again.');
      return;
    }

    const base =
      name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'custommarket-design';
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${base}-${placement}-print.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleFocusProduct = () => {
    setMenuError('');
    const select = document.getElementById('design-product');
    if (select) {
      select.scrollIntoView({ behavior: 'smooth', block: 'center' });
      select.focus({ preventScroll: true });
      return;
    }
    setMenuError(
      design
        ? 'The product is locked for saved designs and cannot be changed.'
        : 'No products are available to select right now.',
    );
  };

  const buildSaveData = () => {
    const canvas = canvasRef.current;
    const canvasJson = canvas?.getCanvasJson();
    if (!canvasJson) {
      return { error: 'The canvas is not ready. Reload the page and try again.' };
    }

    const designData = serializeDesignData(canvasJson, {
      variantId: selectedVariant?.id ?? null,
      variantColor: selectedVariant?.color ?? null,
      placement,
    });

    if (designData.length > DESIGN_DATA_MAX_LENGTH) {
      return {
        error: `The design data is ${designData.length.toLocaleString()} characters. The backend limit is ${DESIGN_DATA_MAX_LENGTH.toLocaleString()}. Remove an image or use a simpler image and try again.`,
      };
    }

    return { designData };
  };

  const handleSave = async () => {
    if (saving || visibilityBusy) return;

    const trimmedName = name.trim();
    const nextErrors = {};

    if (!trimmedName) {
      nextErrors.name = 'Design name is required.';
    } else if (trimmedName.length > DESIGN_NAME_MAX_LENGTH) {
      nextErrors.name = `Design name cannot exceed ${DESIGN_NAME_MAX_LENGTH} characters.`;
    }

    if (selectedProductId == null) {
      nextErrors.product = 'Choose a product before saving this design.';
    }

    setFieldErrors(nextErrors);
    setSaveError('');
    setSaveMessage('');

    if (Object.keys(nextErrors).length > 0) return;

    const saveData = buildSaveData();
    if (saveData.error) {
      setSaveError(saveData.error);
      return;
    }

    const payload = { name: trimmedName, designData: saveData.designData };
    if (design) {
      if (design.thumbnailUrl) {
        payload.thumbnailUrl = design.thumbnailUrl;
      }
    } else {
      payload.productId = selectedProductId;
      payload.visibility = 'PRIVATE';
    }

    setSaving(true);
    try {
      const response = design
        ? await updateDesign(design.id, payload)
        : await createDesign(payload);

      const wasNew = !design;
      setDesign(response);
      setName(response.name);
      setSavedVariantId(effectiveVariantId);
      setSavedPlacement(placement);
      canvasRef.current?.markClean();
      setCanvasDirty(false);
      setFieldErrors({});
      setSaveMessage(
        response.visibility === 'PRIVATE'
          ? wasNew
            ? 'Design saved privately.'
            : 'Changes saved. This design is private.'
          : 'Changes saved. This design is published to the community.',
      );

      if (wasNew) {
        const nextParams = new URLSearchParams(window.location.search);
        nextParams.delete('productId');
        nextParams.set('designId', String(response.id));
        setSearchParams(nextParams, { replace: true });
      }
    } catch (error) {
      if (error.response?.status === 401) {
        logout();
        return;
      }

      const apiFieldErrors = getApiFieldErrors(error, ['name', 'designData', 'thumbnailUrl']);
      if (apiFieldErrors.name) {
        setFieldErrors({ name: apiFieldErrors.name });
      }
      if (error.response?.status === 403) {
        setSaveError('You are not allowed to modify this design.');
      } else if (error.response?.status === 404) {
        setSaveError(
          `${getApiErrorMessage(error)} Reload the page or open the design again from My Designs.`,
        );
      } else {
        setSaveError(getApiErrorMessage(error));
      }
    } finally {
      setSaving(false);
    }
  };

  const handleVisibilityChange = async (nextVisibility) => {
    if (!design || saving || visibilityBusy || isDirty) return;

    setVisibilityBusy(true);
    setSaveError('');
    setSaveMessage('');

    try {
      const response =
        nextVisibility === 'COMMUNITY'
          ? await publishDesign(design.id)
          : await makeDesignPrivate(design.id);

      setDesign(response);

      if (response.visibility === 'COMMUNITY') {
        setSaveMessage('Design published to the community.');
      } else if (response.visibility === 'PRIVATE') {
        setSaveMessage('Design is now private.');
      } else {
        setSaveError(
          'The server returned an unexpected visibility. Refresh the page to check the current state.',
        );
      }
    } catch (error) {
      if (error.response?.status === 401) {
        logout();
        return;
      }
      if (error.response?.status === 403) {
        setSaveError('You are not allowed to change the visibility of this design.');
      } else if (error.response?.status === 404) {
        setSaveError('This design could not be found. It may have been deleted.');
      } else {
        setSaveError(getApiErrorMessage(error));
      }
    } finally {
      setVisibilityBusy(false);
    }
  };

  const selectedColorLabel = selectedVariant?.color || '';
  const productName =
    product?.name ||
    design?.productName ||
    (selectedProductId != null ? `Product #${selectedProductId}` : '');
  const previewStatus =
    selectedProductId == null
      ? 'empty'
      : isProductLoading
        ? 'loading'
        : detailsState.error
          ? 'error'
          : 'ready';
  const preview = {
    status: previewStatus,
    imageUrl: selectedVariant?.imageUrl || product?.imageUrl || '',
    productName: productName || 'Selected product',
    colorHex: previewColorHex,
    colorLabel: selectedColorLabel,
  };
  const controlDisabled = saving;
  const productsError = !needsProductList ? '' : productsState.error;
  const hasSelectedInList = products.some((item) => item.id === selectedProductId);

  return (
    <section className="cm-studio">
      <div className="cm-container">
        <header className="cm-studio__header">
          <div>
            <span className="cm-eyebrow">Design Studio</span>
            <h1 className="cm-studio__title">Design something that is yours</h1>
            <p className="cm-studio__subtitle">
              Pick a real product, build artwork with AI or the manual tools, preview it in 3D, then
              save it privately or share it with the community.
            </p>
          </div>
          <div className="cm-studio__header-actions">
            <span className={`cm-studio__dirty ${isDirty ? 'is-dirty' : ''}`}>
              {isDirty ? 'Unsaved changes' : design ? 'All changes saved' : 'New design'}
            </span>
            <Button to="/designs" variant="outline" size="sm">
              My Designs
            </Button>
          </div>
        </header>

        <StudioMenubar
          disabled={controlDisabled}
          saving={saving}
          studioView={studioView}
          onViewChange={setStudioView}
          placement={placement}
          onPlacementChange={handlePlacementChange}
          colorOptions={colorOptions}
          selectedColorKey={selectedColorKey}
          onColorSelect={handleColorSelect}
          onFocusProduct={handleFocusProduct}
          onNewDesign={handleNewDesign}
          onSave={handleSave}
          onExport={handleExport}
          onUndo={() => runCanvasCommand(() => canvasRef.current?.undo())}
          onRedo={() => runCanvasCommand(() => canvasRef.current?.redo())}
          onDuplicate={() => runCanvasCommand(() => canvasRef.current?.duplicateSelected())}
          onDelete={() => runCanvasCommand(() => canvasRef.current?.deleteSelected())}
          onZoomIn={() => runCanvasCommand(() => canvasRef.current?.zoomIn())}
          onZoomOut={() => runCanvasCommand(() => canvasRef.current?.zoomOut())}
          onFitToScreen={() => runCanvasCommand(() => canvasRef.current?.fitToScreen())}
          onAiGenerate={() => {
            setMenuError('');
            window.setTimeout(() => aiStudioRef.current?.generate(), 0);
          }}
          onAiOpen={() => {
            setMenuError('');
            window.setTimeout(() => aiStudioRef.current?.focusPrompt(), 0);
          }}
        />

        {(saveError || saveMessage || menuError) && (
          <div
            className={`cm-studio__alert ${saveError || menuError ? 'is-error' : 'is-success'}`}
            role={saveError || menuError ? 'alert' : 'status'}
          >
            <span>{saveError || menuError || saveMessage}</span>
          </div>
        )}

        <div className="cm-studio__layout">
          <div className="cm-studio__canvas-column">
            <div className="cm-studio__viewbar">
              <div className="cm-studio__view-switch" role="group" aria-label="Studio view">
                <button
                  type="button"
                  className={`cm-studio__view-tab ${studioView === '2d' ? 'is-active' : ''}`}
                  onClick={() => setStudioView('2d')}
                  aria-pressed={studioView === '2d'}
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                    <path d="M4 5.5h16v13H4v-13Z" strokeLinejoin="round" />
                    <path d="m7.5 14 3-3.4 2.2 2.4 1.8-1.7 2 2.7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  2D editor
                </button>
                <button
                  type="button"
                  className={`cm-studio__view-tab ${studioView === '3d' ? 'is-active' : ''}`}
                  onClick={() => setStudioView('3d')}
                  aria-pressed={studioView === '3d'}
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                    <path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9Z" strokeLinejoin="round" />
                    <path d="M4 7.5 12 12l8-4.5M12 12v9" strokeLinejoin="round" />
                  </svg>
                  3D preview
                </button>
              </div>

              <div className="cm-studio__print-side">
                <span className="cm-studio__print-side-label">Print side</span>
                <div className="cm-studio__print-side-options" role="group" aria-label="Artwork print side">
                  {[
                    { id: 'front', label: 'Front' },
                    { id: 'back', label: 'Back' },
                  ].map((side) => (
                    <button
                      key={side.id}
                      type="button"
                      className={`cm-studio__print-side-button ${
                        placement === side.id ? 'is-active' : ''
                      }`}
                      onClick={() => handlePlacementChange(side.id)}
                      aria-pressed={placement === side.id}
                      disabled={controlDisabled}
                    >
                      {side.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="cm-studio__view-panel" hidden={studioView !== '2d'}>
              <DesignCanvas
                ref={canvasRef}
                initialCanvasJson={initialCanvasJson}
                preview={preview}
                placement={placement}
                onDirtyChange={handleCanvasDirtyChange}
                onArtworkChange={handleArtworkChange}
                onSaveRequest={handleSave}
                disabled={controlDisabled || studioView === '3d'}
              />
            </div>

            <div className="cm-studio__view-panel" hidden={studioView !== '3d'}>
              <ProductPreview3D
                artworkUrl={artwork.url}
                hasArtwork={artwork.objectCount > 0}
                placement={placement}
                onPlacementChange={handlePlacementChange}
                productName={productName}
                productColor={selectedColorLabel}
                colorHex={previewColorHex}
                colorOptions={colorOptions}
                selectedColorKey={selectedColorKey}
                onColorSelect={handleColorSelect}
                active={studioView === '3d'}
                disabled={controlDisabled}
              />
            </div>

            {selectedColorLabel && (
              <p className="cm-studio__color-note">
                Preview color: <strong>{selectedColorLabel}</strong>
                {previewColorHex
                  ? ' — the tint is an approximate preview, not a manufacturing guarantee.'
                  : ' — this color name cannot be previewed exactly.'}
              </p>
            )}
          </div>

          <aside className="cm-studio__panel" aria-label="Design tools">
            <section className="cm-studio__card">
              <h2>Design details</h2>

              <div className="cm-field">
                <label className="cm-field__label" htmlFor="design-name">
                  Design name
                </label>
                <input
                  id="design-name"
                  type="text"
                  className={`cm-field__input ${fieldErrors.name ? 'is-invalid' : ''}`}
                  value={name}
                  onChange={handleNameChange}
                  maxLength={DESIGN_NAME_MAX_LENGTH}
                  placeholder="e.g. Weekend market tote"
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={fieldErrors.name ? 'design-name-error' : 'design-name-hint'}
                  disabled={controlDisabled}
                />
                {fieldErrors.name ? (
                  <p className="cm-field__error" id="design-name-error">
                    {fieldErrors.name}
                  </p>
                ) : (
                  <p className="cm-studio__hint" id="design-name-hint">
                    {name.length}/{DESIGN_NAME_MAX_LENGTH} characters
                  </p>
                )}
              </div>

              <div className="cm-field">
                <label className="cm-field__label" htmlFor="design-product">
                  Product
                </label>

                {design ? (
                  <>
                    <div className="cm-studio__locked-product">
                      <span>{productName || 'Saved product'}</span>
                      <span className="cm-studio__locked-badge">Locked</span>
                    </div>
                    <p className="cm-studio__hint">
                      The product cannot be changed after a design is saved.
                    </p>
                  </>
                ) : productsLoading ? (
                  <span className="cm-skeleton cm-studio__field-skeleton" />
                ) : productsError ? (
                  <div className="cm-studio__inline-error" role="alert">
                    <p>{productsError}</p>
                    <Button variant="outline" size="sm" onClick={() => setProductsKey((key) => key + 1)}>
                      Retry
                    </Button>
                  </div>
                ) : products.length === 0 ? (
                  <div className="cm-studio__notice">
                    <p>
                      No active products are available. A real product is required before a design
                      can be saved. The canvas tools are still available to try.
                    </p>
                    <Link to="/marketplace">Browse the marketplace</Link>
                  </div>
                ) : (
                  <>
                    <select
                      id="design-product"
                      className={`cm-field__input ${fieldErrors.product ? 'is-invalid' : ''}`}
                      value={selectedProductId ?? ''}
                      onChange={handleProductChange}
                      aria-invalid={Boolean(fieldErrors.product)}
                      aria-describedby={
                        fieldErrors.product ? 'design-product-error' : 'design-product-hint'
                      }
                      disabled={controlDisabled}
                    >
                      <option value="">Select a product…</option>
                      {selectedProductId != null && !hasSelectedInList && (
                        <option value={selectedProductId}>
                          Product #{selectedProductId} (not in active catalogue)
                        </option>
                      )}
                      {products.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                          {item.customizable ? '' : ' (not customizable)'}
                        </option>
                      ))}
                    </select>
                    <p className="cm-studio__hint" id="design-product-hint">
                      Product images come from the live marketplace catalogue.
                    </p>
                  </>
                )}

                {fieldErrors.product && (
                  <p className="cm-field__error" id="design-product-error">
                    {fieldErrors.product}
                  </p>
                )}
              </div>

              {selectedProductId != null && (
                <div className="cm-field">
                  <span className="cm-field__label" id="design-color-label">
                    Product color
                  </span>

                  {isProductLoading ? (
                    <span className="cm-skeleton cm-studio__field-skeleton" />
                  ) : detailsReady && detailsState.error ? (
                    <div className="cm-studio__inline-error" role="alert">
                      <p>
                        {detailsState.notFound
                          ? 'This product is no longer available. Its preview cannot be shown.'
                          : detailsState.error}
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setProductReloadKey((key) => key + 1)}
                      >
                        Retry
                      </Button>
                    </div>
                  ) : detailsReady && detailsState.variantsError ? (
                    <div className="cm-studio__inline-error" role="alert">
                      <p>Colors could not be loaded. {detailsState.variantsError}</p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setProductReloadKey((key) => key + 1)}
                      >
                        Retry
                      </Button>
                    </div>
                  ) : colorOptions.length > 0 ? (
                    <>
                      <div
                        className="cm-studio__colors"
                        role="group"
                        aria-labelledby="design-color-label"
                      >
                        {colorOptions.map((option) => (
                          <button
                            key={option.key}
                            type="button"
                            className={`cm-studio__color ${
                              selectedColorKey === option.key ? 'is-selected' : ''
                            }`}
                            onClick={() => handleColorSelect(option.variantId)}
                            aria-pressed={selectedColorKey === option.key}
                            disabled={controlDisabled}
                          >
                            <span
                              className={`cm-studio__swatch ${
                                option.hex ? '' : 'is-unknown'
                              }`}
                              style={option.hex ? { backgroundColor: option.hex } : undefined}
                              aria-hidden="true"
                            />
                            <span>{option.color}</span>
                          </button>
                        ))}
                      </div>
                      {selectedVariant?.price != null && (
                        <p className="cm-studio__hint">
                          Selected variant price: {formatPrice(selectedVariant.price)}
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="cm-studio__hint">
                      No color variants are listed for this product.
                    </p>
                  )}
                </div>
              )}
            </section>

            <section className="cm-studio__card">
              <h2>Add text</h2>
              <form className="cm-studio__tool-form" onSubmit={handleTextSubmit} noValidate>
                <div className="cm-field">
                  <label className="cm-field__label" htmlFor="design-text">
                    Text
                  </label>
                  <input
                    id="design-text"
                    type="text"
                    className={`cm-field__input ${textError ? 'is-invalid' : ''}`}
                    value={textDraft}
                    onChange={(event) => {
                      setTextDraft(event.target.value);
                      setTextError('');
                    }}
                    maxLength={200}
                    placeholder="Add a name, slogan or note"
                    aria-invalid={Boolean(textError)}
                    aria-describedby={textError ? 'design-text-error' : undefined}
                    disabled={controlDisabled}
                  />
                  {textError && (
                    <p className="cm-field__error" id="design-text-error">
                      {textError}
                    </p>
                  )}
                </div>

                <div className="cm-studio__inline-fields">
                  <div className="cm-field">
                    <label className="cm-field__label" htmlFor="design-text-size">
                      Size
                    </label>
                    <input
                      id="design-text-size"
                      type="number"
                      min="12"
                      max="120"
                      step="1"
                      className="cm-field__input"
                      value={textSize}
                      onChange={(event) => {
                        const next = Number(event.target.value);
                        setTextSize(Number.isFinite(next) ? Math.min(120, Math.max(12, next)) : 40);
                      }}
                      disabled={controlDisabled}
                    />
                  </div>
                  <div className="cm-field">
                    <label className="cm-field__label" htmlFor="design-text-color">
                      Color
                    </label>
                    <input
                      id="design-text-color"
                      type="color"
                      className="cm-studio__color-input"
                      value={textColor}
                      onChange={(event) => setTextColor(event.target.value)}
                      disabled={controlDisabled}
                    />
                  </div>
                </div>

                <Button type="submit" variant="outline" size="sm" disabled={controlDisabled}>
                  Add text to canvas
                </Button>
              </form>
              <p className="cm-studio__hint cm-studio__hint--spaced">
                Select a text layer to edit its wording, font, size, color, alignment and opacity in
                the inspector below the canvas.
              </p>
            </section>

            <section className="cm-studio__card">
              <h2>Add image</h2>
              <div className="cm-field">
                <label className="cm-field__label" htmlFor="design-image">
                  Image file
                </label>
                <input
                  id="design-image"
                  type="file"
                  className="cm-studio__file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageChange}
                  aria-describedby="design-image-hint"
                  disabled={controlDisabled || addingImage}
                />
                <p className="cm-studio__hint" id="design-image-hint">
                  PNG, JPEG or WebP, up to 5 MB. Images are resized and embedded inside the saved
                  design data, which is limited to 65,535 characters.
                </p>
                {addingImage && (
                  <p className="cm-studio__hint" role="status">
                    Preparing image…
                  </p>
                )}
                {imageError && (
                  <p className="cm-field__error" role="alert">
                    {imageError}
                  </p>
                )}
              </div>
            </section>

            <section className="cm-studio__card">
              <h2>Shapes &amp; templates</h2>
              <p className="cm-studio__hint">
                Add an editable building block, then move, resize or restyle it on the canvas.
              </p>

              <div className="cm-studio__tool-group">
                <span className="cm-studio__tool-group-label" id="cm-shape-label">
                  Shapes
                </span>
                <div className="cm-studio__shape-grid" role="group" aria-labelledby="cm-shape-label">
                  <button
                    type="button"
                    className="cm-studio__tool-button"
                    onClick={() => handleAddShape('rect')}
                    disabled={controlDisabled}
                  >
                    <span className="cm-studio__tool-icon is-rect" aria-hidden="true" />
                    Rectangle
                  </button>
                  <button
                    type="button"
                    className="cm-studio__tool-button"
                    onClick={() => handleAddShape('circle')}
                    disabled={controlDisabled}
                  >
                    <span className="cm-studio__tool-icon is-circle" aria-hidden="true" />
                    Circle
                  </button>
                  <button
                    type="button"
                    className="cm-studio__tool-button"
                    onClick={() => handleAddShape('triangle')}
                    disabled={controlDisabled}
                  >
                    <span className="cm-studio__tool-icon is-triangle" aria-hidden="true" />
                    Triangle
                  </button>
                </div>
              </div>

              <div className="cm-studio__tool-group">
                <span className="cm-studio__tool-group-label" id="cm-template-label">
                  Templates
                </span>
                <div
                  className="cm-studio__template-grid"
                  role="group"
                  aria-labelledby="cm-template-label"
                >
                  {TEMPLATES.map((template) => (
                    <button
                      key={template.id}
                      type="button"
                      className="cm-studio__template-button"
                      onClick={() => handleAddTemplate(template.id)}
                      disabled={controlDisabled}
                    >
                      <span>{template.label}</span>
                      <small>{template.description}</small>
                    </button>
                  ))}
                </div>
              </div>

              {toolsError && (
                <p className="cm-field__error" role="alert">
                  {toolsError}
                </p>
              )}
            </section>

            <section className="cm-studio__card cm-studio__card--save">
              <div className="cm-studio__save-head">
                <h2>Save &amp; publish</h2>
                <VisibilityBadge visibility={design?.visibility} saved={Boolean(design)} />
              </div>

              {!design ? (
                <p className="cm-studio__hint">
                  New designs are saved as <strong>private</strong> first.
                </p>
              ) : design.visibility === 'COMMUNITY' ? (
                <p className="cm-studio__hint">
                  This design is public. Saving changes updates the version visible to the
                  community.
                </p>
              ) : (
                <p className="cm-studio__hint">
                  This design is private. Publish it when you are ready to share it.
                </p>
              )}

              <Button
                variant="primary"
                className="cm-studio__save-button"
                onClick={handleSave}
                disabled={saving || visibilityBusy || !isDirty}
              >
                {saving ? 'Saving…' : design ? 'Save changes' : 'Save design privately'}
              </Button>

              {design && (
                <Button
                  variant="outline"
                  onClick={() =>
                    handleVisibilityChange(
                      design.visibility === 'COMMUNITY' ? 'PRIVATE' : 'COMMUNITY',
                    )
                  }
                  disabled={saving || visibilityBusy || isDirty}
                >
                  {visibilityBusy
                    ? 'Updating…'
                    : design.visibility === 'COMMUNITY'
                      ? 'Return to private'
                      : 'Publish to community'}
                </Button>
              )}

              {design && isDirty && (
                <p className="cm-studio__hint">
                  Save your changes before changing visibility. Visibility actions always use the
                  saved version on the server.
                </p>
              )}

              <p className="cm-studio__shortcut">
                Tip: use <kbd>Ctrl</kbd> + <kbd>S</kbd> to save ( <kbd>⌘</kbd> + <kbd>S</kbd> on
                macOS ).
              </p>
            </section>
          </aside>
        </div>

        <div className="cm-studio__ai-wrap">
          <AiDesignGenerator
            ref={aiStudioRef}
            productName={productName}
            productColor={selectedColorLabel}
            productColorHex={previewColorHex || ''}
            placement={placement}
            onPlacementChange={handlePlacementChange}
            onApprove={handleAiArtwork}
            disabled={controlDisabled}
          />
        </div>
      </div>
    </section>
  );
}

export default DesignWorkspace;
