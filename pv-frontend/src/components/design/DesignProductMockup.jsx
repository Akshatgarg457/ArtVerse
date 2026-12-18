import { useEffect, useRef, useState } from 'react';
import ProductImage from '../marketplace/ProductImage';
import { ProductSilhouette } from './ProductSilhouettes';
import { STUDIO_PRODUCTS } from '../../data/studioCatalog';
import { fetchMyDesign } from '../../services/designs';
import { productMatchesStudioType, studioCategoryForDesign, studioTypeForDesign } from '../../utils/studioProductMatch';
import './DesignProductMockup.css';

function DesignProductMockup({ design, loadMissingArtwork = false, preferSavedPreview = false }) {
  const previewRef = useRef(null);
  const [isVisible, setIsVisible] = useState(!loadMissingArtwork);
  const [failedArtworkUrls, setFailedArtworkUrls] = useState([]);
  const [generatedArtwork, setGeneratedArtwork] = useState(null);
  const [loadedDesign, setLoadedDesign] = useState(null);
  const detail = loadedDesign?.id === design.id ? loadedDesign : null;
  const artworkDesign = { ...detail, ...design };
  const side = artworkDesign.frontPreviewUrl ? 'front' : artworkDesign.backPreviewUrl ? 'back' : artworkDesign.placement || 'front';
  const previewUrl = side === 'back' ? artworkDesign.backPreviewUrl : artworkDesign.frontPreviewUrl;
  const usablePreview = previewUrl && !failedArtworkUrls.includes(previewUrl) ? previewUrl : null;
  const source = side === 'back'
    ? artworkDesign.backArtworkJson || detail?.backArtworkJson
    : artworkDesign.frontArtworkJson || detail?.frontArtworkJson;

  useEffect(() => {
    if (!loadMissingArtwork) return undefined;
    if (!previewRef.current || !('IntersectionObserver' in window)) {
      setIsVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setIsVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: '250px' });
    observer.observe(previewRef.current);
    return () => observer.disconnect();
  }, [loadMissingArtwork]);

  useEffect(() => {
    if (!loadMissingArtwork || !isVisible || usablePreview || source || detail || !design.id) return undefined;
    const controller = new AbortController();
    fetchMyDesign(design.id, { signal: controller.signal })
      .then(saved => { if (!controller.signal.aborted) setLoadedDesign(saved); })
      .catch(() => {});
    return () => controller.abort();
  }, [loadMissingArtwork, isVisible, usablePreview, source, detail, design.id]);

  useEffect(() => {
    if (usablePreview || !source) return undefined;
    let cancelled = false;
    let canvas;
    (async () => {
      const { StaticCanvas } = await import('fabric');
      if (cancelled) return;
      canvas = new StaticCanvas(document.createElement('canvas'), { width: 380, height: 460 });
      await canvas.loadFromJSON(typeof source === 'string' ? JSON.parse(source) : source);
      canvas.renderAll();
      if (!cancelled) setGeneratedArtwork(canvas.toDataURL({ format: 'png' }));
    })().catch(() => {});
    return () => { cancelled = true; canvas?.dispose(); };
  }, [usablePreview, source]);

  const name = (design.productName || '').toLowerCase();
  const category = studioCategoryForDesign(artworkDesign) || STUDIO_PRODUCTS.find(item =>
    item.id === design.categoryId || item.id === design.productId ||
    item.name.toLowerCase() === name || name.includes(item.name.toLowerCase()),
  );
  const artwork = [usablePreview, generatedArtwork, artworkDesign.thumbnailUrl]
    .find(value => value && !failedArtworkUrls.includes(value));
  if (preferSavedPreview && usablePreview) {
    return (
      <div ref={previewRef} className="cm-design-preview cm-design-preview--photo">
        <img className="cm-design-preview__photo" src={usablePreview} alt={`Preview of ${design.name}`}
          loading="lazy" onError={() => setFailedArtworkUrls(urls => [...urls, usablePreview])} />
      </div>
    );
  }
  if (!category) {
    return <ProductImage src={artwork} alt={`Preview of ${design.name}`} />;
  }
  const type = category.types.find(item => design.productId &&
    productMatchesStudioType({ name: design.productName }, item.id)) || studioTypeForDesign(artworkDesign) || category.types[0];
  return (
    <div ref={previewRef} className="cm-design-preview" role="img" aria-label={`${design.name} on a ${category.name}`}>
      <div className="cm-design-preview__product">
        <ProductSilhouette
          categoryId={category.id}
          typeId={type.silhouette || type.id}
          color={artworkDesign.color || artworkDesign.selectedColor || type.defaultColor || '#ffffff'}
          placement={side}
        />
        {artwork && <img src={artwork} alt="" loading="lazy" onError={() => setFailedArtworkUrls(urls => [...urls, artwork])} />}
      </div>
    </div>
  );
}

export default DesignProductMockup;
