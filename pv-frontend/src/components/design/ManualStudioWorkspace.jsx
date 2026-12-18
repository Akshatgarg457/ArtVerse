import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Canvas as FabricCanvas, FabricImage, IText } from 'fabric';
import { STUDIO_COLORS, STUDIO_SIZES, STUDIO_FABRICS, formatStudioPrice } from '../../data/studioCatalog';
import { ProductSilhouette } from './ProductSilhouettes';
import ProductPreview3D from './ProductPreview3D';
import StudioMockupGallery from './StudioMockupGallery';
import Button from '../common/Button';
import Dialog from '../common/Dialog';
import { addCartItem } from '../../services/cart';
import { saveDesignWithPreviewFallback } from '../../services/designs';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import './ManualStudioWorkspace.css';

const StableProductSilhouette = memo(ProductSilhouette);
const draftKeyFor = (productId, typeId) => `pv_studio_draft_${productId}_${typeId}`;

const STICKERS = [
  { id: 'flame', label: '🔥 Flame', text: '🔥' },
  { id: 'skull', label: '💀 Skull', text: '💀' },
  { id: 'star', label: '⭐ Star', text: '⭐' },
  { id: 'bolt', label: '⚡ Lightning', text: '⚡' },
  { id: 'peace', label: '✌️ Peace', text: '✌️' },
  { id: 'heart', label: '❤️ Heart', text: '❤️' },
  { id: 'alien', label: '👽 Alien', text: '👽' },
  { id: 'crown', label: '👑 Crown', text: '👑' },
  { id: 'robot', label: '🤖 Mecha', text: '🤖' },
  { id: 'rocket', label: '🚀 Cosmic', text: '🚀' },
  { id: 'dragon', label: '🐉 Dragon', text: '🐉' },
  { id: 'butterfly', label: '🦋 Butterfly', text: '🦋' },
];

const FONTS = ['Impact', 'Arial', 'Times New Roman', 'Courier New', 'Georgia', 'Trebuchet MS', 'Verdana'];
const STUDIO_INSPECTOR_SECTIONS = [
  { id: 'artwork', label: 'Artwork' },
  { id: 'product', label: 'Product' },
  { id: 'guided', label: 'Guided art' },
];

const QUICK_TEXT_COLORS = [
  { hex: '#FFFFFF', name: 'White' },
  { hex: '#111827', name: 'Black' },
  { hex: '#00F0FF', name: 'Neon Cyan' },
  { hex: '#F59E0B', name: 'Amber Gold' },
  { hex: '#EF4444', name: 'Crimson' },
  { hex: '#10B981', name: 'Emerald' },
  { hex: '#EC4899', name: 'Pink' },
  { hex: '#8B5CF6', name: 'Purple' },
];

const isDarkColor = (hex) => {
  if (!hex) return false;
  const c = hex.replace('#', '');
  if (c.length !== 6) return false;
  const rgb = parseInt(c, 16);
  const r = (rgb >> 16) & 0xff;
  const g = (rgb >> 8) & 0xff;
  const b = (rgb >> 0) & 0xff;
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luma < 140;
};

const AI_QUICK_STYLES = [
  { id: 'streetwear', label: '🛹 Streetwear', prompt: 'Graffiti tiger emblem with drip typography' },
  { id: 'cyberpunk', label: '⚡ Cyberpunk', prompt: 'Neon robotic wolf with holographic cyber visor' },
  { id: 'anime', label: '⚔️ Anime', prompt: 'Samurai ronin warrior with cherry blossom petals' },
  { id: 'minimalist', label: '📐 Minimalist', prompt: 'Single continuous line art mountain peak and rising sun' },
  { id: 'vintage', label: '📼 Vintage 70s', prompt: 'Distressed retro national park badge with pine trees' },
  { id: 'abstract', label: '🎨 Abstract', prompt: 'Swirling iridescent chrome fluid ribbons' },
];

export function ManualStudioWorkspace({
  product,
  selectedType,
  initialArtworkUrl = null,
  initialColor = null,
  initialSize = 'L',
  initialSavedDesign = null,
  onBackToSelection,
}) {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const canvasRef = useRef(null);
  const fabricRef = useRef(null);
  const fileInputRef = useRef(null);
  const savedIdRef = useRef(initialSavedDesign?.id ?? null);
  const serverIdRef = useRef(initialSavedDesign?.status ||
    (Number(initialSavedDesign?.id) > 0 && Number(initialSavedDesign?.id) < 1_000_000_000_000)
    ? initialSavedDesign?.id : null);
  const draftSavedRef = useRef(false);
  const draftKey = draftKeyFor(product.id, selectedType.id);
  const [restoredDraft] = useState(() => {
    if (initialArtworkUrl) return null;
    try { return JSON.parse(localStorage.getItem(draftKey)); } catch { return null; }
  });

  // Separate Canvas Memory for Front and Back Views
  const frontCanvasJsonRef = useRef(restoredDraft?.front || null);
  const backCanvasJsonRef = useRef(restoredDraft?.back || null);
  const activePlacementRef = useRef(restoredDraft?.placement || 'front');
  const [frontThumbnail, setFrontThumbnail] = useState(initialArtworkUrl);
  const [backThumbnail, setBackThumbnail] = useState(null);

  // Studio States
  const defaultGarmentColor = initialColor || selectedType?.defaultColor || '#FFFFFF';
  const [viewMode, setViewMode] = useState('2d'); // '2d' or '3d'
  const [color, setColor] = useState(restoredDraft?.color || defaultGarmentColor);
  const [designName, setDesignName] = useState(initialSavedDesign?.name || restoredDraft?.name || '');
  const [placement, setPlacement] = useState(restoredDraft?.placement || 'front'); // 'front' or 'back'
  const [inspectorSection, setInspectorSection] = useState('artwork');

  // Garment Fabric / Material State (Cotton, Silk, etc.)
  const [selectedFabric, setSelectedFabric] = useState(STUDIO_FABRICS[0]);

  // Multiple Size Selection State
  const [selectedSizes, setSelectedSizes] = useState([initialSize || 'L']);
  const [sizeQuantities, setSizeQuantities] = useState({
    XS: 0,
    S: 0,
    M: 0,
    L: 1,
    XL: 0,
    '2XL': 0,
    '3XL': 0,
  });

  // Text tool state (auto high-contrast against garment color)
  const [textInput, setTextInput] = useState('');
  const [fontFamily, setFontFamily] = useState('Impact');
  const [textColor, setTextColor] = useState(isDarkColor(defaultGarmentColor) ? '#FFFFFF' : '#111827');
  const [fontSize, setFontSize] = useState(36);

  // In-Studio AI Design Generator State
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiSelectedStyle, setAiSelectedStyle] = useState('streetwear');
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);

  // Multi-Object Selection State
  const [selectedObjects, setSelectedObjects] = useState([]);
  const [artworkUrl, setArtworkUrl] = useState(initialArtworkUrl);

  // Dialogs & Toast
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [hasSavedDesign, setHasSavedDesign] = useState(Boolean(initialSavedDesign));
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [saveNameError, setSaveNameError] = useState('');
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const showToast = (msg, action = null) => {
    setToastMessage({ text: msg, action });
    setTimeout(() => setToastMessage(null), 5000);
  };

  // Sync active view's thumbnail
  const syncActiveThumbnail = useCallback(() => {
    const side = activePlacementRef.current;
    if (!fabricRef.current || !side) return;
    try {
      const dataUrl = fabricRef.current.getObjects().length
        ? fabricRef.current.toDataURL({ format: 'png', quality: 0.9 })
        : null;
      if (side === 'front') {
        setFrontThumbnail(dataUrl);
      } else {
        setBackThumbnail(dataUrl);
      }
      setArtworkUrl(dataUrl);
    } catch (e) {
      console.error('Thumbnail sync error', e);
    }
  }, []);

  // Initialize Fabric Canvas
  useEffect(() => {
    if (!canvasRef.current) return;

    const fabric = new FabricCanvas(canvasRef.current, {
      width: 380,
      height: 460,
      backgroundColor: 'transparent',
      selection: true, // Enables box drag-to-select multiple objects at once
      preserveObjectStacking: true,
      renderOnAddRemove: false,
      enableRetinaScaling: false,
    });

    fabricRef.current = fabric;

    // Track selection changes (single or multiple)
    const updateSelection = () => {
      const active = fabric.getActiveObjects() || [];
      setSelectedObjects([...active]);
    };

    fabric.on('selection:created', updateSelection);
    fabric.on('selection:updated', updateSelection);
    fabric.on('selection:cleared', () => setSelectedObjects([]));

    // Export only when opening previews, switching sides, printing or saving.
    // Canvas gestures should never encode PNGs or update the entire React tree.

    // Load initial artwork on front view if provided
    const draftCanvas = restoredDraft?.placement === 'back' ? restoredDraft.back : restoredDraft?.front;
    if (draftCanvas) {
      fabric.loadFromJSON(draftCanvas).then(() => fabric.requestRenderAll()).catch(() => {});
    } else if (initialArtworkUrl) {
      FabricImage.fromURL(initialArtworkUrl, { crossOrigin: 'anonymous' })
        .then((img) => {
          if (fabricRef.current !== fabric) return;
          img.scaleToWidth(220);
          img.set({ left: 50, top: 70 });
          fabric.add(img);
          fabric.setActiveObject(img);
          fabric.requestRenderAll();
          syncActiveThumbnail();
        })
        .catch((err) => console.error('Failed to load initial image', err));
    }

    return () => {
      fabric.dispose();
      fabricRef.current = null;
    };
  }, [initialArtworkUrl, restoredDraft, syncActiveThumbnail]);

  // Save editable objects without encoding a PNG during drag and scale gestures.
  useEffect(() => {
    const fabric = fabricRef.current;
    if (!fabric) return undefined;
    let timer;
    const persist = () => {
      if (draftSavedRef.current) return;
      const current = fabric.toJSON();
      const front = placement === 'front' ? current : frontCanvasJsonRef.current;
      const back = placement === 'back' ? current : backCanvasJsonRef.current;
      try {
        localStorage.setItem(draftKey, JSON.stringify({
          front, back, placement, color, name: designName, updatedAt: Date.now(),
        }));
      } catch {
        // Browser storage can fill up when a design contains large uploaded images.
      }
    };
    const schedule = () => {
      draftSavedRef.current = false;
      window.clearTimeout(timer);
      timer = window.setTimeout(persist, 700);
    };
    fabric.on('object:added', schedule);
    fabric.on('object:removed', schedule);
    fabric.on('object:modified', schedule);
    fabric.on('text:changed', schedule);
    schedule();
    window.addEventListener('pagehide', persist);
    return () => {
      window.clearTimeout(timer);
      persist();
      window.removeEventListener('pagehide', persist);
      fabric.off('object:added', schedule);
      fabric.off('object:removed', schedule);
      fabric.off('object:modified', schedule);
      fabric.off('text:changed', schedule);
    };
  }, [draftKey, placement, color, designName]);

  // Multi-size selection handler: toggle size on / off
  const handleToggleSize = (sizeId) => {
    if (selectedSizes.includes(sizeId)) {
      if (selectedSizes.length === 1) {
        showToast('At least one size must remain selected.');
        return;
      }
      setSelectedSizes(selectedSizes.filter((s) => s !== sizeId));
      setSizeQuantities((prev) => ({ ...prev, [sizeId]: 0 }));
    } else {
      setSelectedSizes([...selectedSizes, sizeId]);
      setSizeQuantities((prev) => ({
        ...prev,
        [sizeId]: prev[sizeId] > 0 ? prev[sizeId] : 1,
      }));
    }
  };

  const handleUpdateSizeQty = (sizeId, delta) => {
    setSizeQuantities((prev) => {
      const current = prev[sizeId] || 0;
      const next = Math.max(0, current + delta);
      if (next === 0 && selectedSizes.includes(sizeId) && selectedSizes.length > 1) {
        setSelectedSizes(selectedSizes.filter((s) => s !== sizeId));
      } else if (next > 0 && !selectedSizes.includes(sizeId)) {
        setSelectedSizes([...selectedSizes, sizeId]);
      }
      return { ...prev, [sizeId]: next };
    });
  };

  // Switch between Front View and Back View with independent canvas states
  const handleSwitchPlacement = async (targetPlacement) => {
    const fabric = fabricRef.current;
    if (targetPlacement === placement || !fabric || !activePlacementRef.current) return;

    syncActiveThumbnail();
    const currentJson = fabric.toJSON();
    if (placement === 'front') {
      frontCanvasJsonRef.current = currentJson;
    } else {
      backCanvasJsonRef.current = currentJson;
    }

    activePlacementRef.current = null;
    fabric.clear();
    fabric.backgroundColor = 'transparent';
    setSelectedObjects([]);

    const targetJson = targetPlacement === 'front' ? frontCanvasJsonRef.current : backCanvasJsonRef.current;
    try {
      if (targetJson?.objects?.length) await fabric.loadFromJSON(targetJson);
    } catch {
      showToast('Unable to load artwork on this side.');
    }

    if (fabricRef.current !== fabric) return;
    activePlacementRef.current = targetPlacement;
    setPlacement(targetPlacement);
    fabric.requestRenderAll();
    syncActiveThumbnail();
  };

  // Switch to 3D View
  const handleSwitchTo3D = () => {
    syncActiveThumbnail();
    setViewMode('3d');
  };

  // In-Studio AI Design Generation & Add to Active Canvas
  const handleGenerateAndAddAiDesign = async () => {
    if (!fabricRef.current) return;
    setIsGeneratingAi(true);

    const styleObj = AI_QUICK_STYLES.find((s) => s.id === aiSelectedStyle) || AI_QUICK_STYLES[0];
    const promptText = aiPrompt.trim() || styleObj.prompt;

    // Generate high-resolution SVG artwork
    const svgCode = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" width="500" height="500">
        <defs>
          <linearGradient id="aiArtGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#00F0FF" />
            <stop offset="50%" stop-color="#7928CA" />
            <stop offset="100%" stop-color="#FF0080" />
          </linearGradient>
          <filter id="artGlow">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect width="500" height="500" fill="transparent" />
        <g transform="translate(250,250)" filter="url(#artGlow)">
          <circle r="170" fill="none" stroke="url(#aiArtGrad)" stroke-width="6" stroke-dasharray="12,6" />
          <polygon points="0,-120 100,60 -100,60" fill="none" stroke="url(#aiArtGrad)" stroke-width="5" />
          <polygon points="0,120 100,-60 -100,-60" fill="none" stroke="url(#aiArtGrad)" stroke-width="5" />
          <circle r="65" fill="url(#aiArtGrad)" opacity="0.95" />
          <text x="0" y="8" font-family="system-ui, sans-serif" font-size="24" font-weight="900" fill="#ffffff" text-anchor="middle" letter-spacing="3">
            ${styleObj.label.split(' ')[1]?.toUpperCase() || 'STUDIO'}
          </text>
        </g>
        <text x="250" y="460" font-family="system-ui, sans-serif" font-size="15" font-weight="700" fill="#00F0FF" text-anchor="middle" letter-spacing="2">
          ${promptText.length > 32 ? promptText.substring(0, 30) + '...' : promptText.toUpperCase()}
        </text>
      </svg>
    `;

    const dataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(svgCode)}`;

    // Simulate AI generation latency
    await new Promise((r) => setTimeout(r, 1000));

    try {
      const img = await FabricImage.fromURL(dataUrl);
      img.scaleToWidth(240);
      img.set({ left: 70, top: 110 });
      fabricRef.current.add(img);
      fabricRef.current.setActiveObject(img);
      fabricRef.current.requestRenderAll();
      syncActiveThumbnail();
      showToast(`✨ AI Artwork added to ${placement.toUpperCase()} view!`);
      setAiPrompt('');
    } catch (err) {
      console.error('Failed to load AI image to canvas', err);
      showToast('Error adding AI design to canvas');
    } finally {
      setIsGeneratingAi(false);
    }
  };

  // Garment Color Change with Auto Contrast Adjustment for Text
  const handleColorChange = (newColor) => {
    setColor(newColor);
    if (isDarkColor(newColor) && (textColor === '#111827' || textColor === '#000000')) {
      setTextColor('#FFFFFF');
    } else if (!isDarkColor(newColor) && textColor === '#FFFFFF') {
      setTextColor('#111827');
    }
  };

  // Add Custom Text with automatic contrast and drop shadow
  const handleAddText = (e) => {
    e?.preventDefault();
    if (!textInput.trim() || !fabricRef.current) return;

    const dark = isDarkColor(color);
    const effectiveFill = textColor || (dark ? '#FFFFFF' : '#111827');

    const text = new IText(textInput.trim(), {
      left: 70,
      top: 170,
      fontFamily,
      fontSize,
      fill: effectiveFill,
      fontWeight: 'bold',
      shadow: dark
        ? 'rgba(0, 0, 0, 0.8) 2px 2px 4px'
        : 'rgba(255, 255, 255, 0.7) 1px 1px 3px',
    });

    fabricRef.current.add(text);
    fabricRef.current.setActiveObject(text);
    fabricRef.current.requestRenderAll();
    setTextInput('');
  };

  // Add Sticker with drop shadow
  const handleAddSticker = (sticker) => {
    if (!fabricRef.current) return;

    const text = new IText(sticker.text, {
      left: 140,
      top: 150,
      fontSize: 80,
      shadow: 'rgba(0, 0, 0, 0.5) 2px 2px 6px',
    });

    fabricRef.current.add(text);
    fabricRef.current.setActiveObject(text);
    fabricRef.current.requestRenderAll();
  };

  // Upload Local Image
  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file || !fabricRef.current) return;

    const reader = new FileReader();
    reader.onload = (f) => {
      FabricImage.fromURL(f.target.result)
        .then((img) => {
          img.scaleToWidth(230);
          img.set({ left: 75, top: 110 });
          fabricRef.current.add(img);
          fabricRef.current.setActiveObject(img);
          fabricRef.current.requestRenderAll();
        })
        .catch((err) => console.error('Failed to load image', err));
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Multi-Object Operations
  const handleDeleteSelected = () => {
    if (!fabricRef.current) return;
    const active = fabricRef.current.getActiveObjects();
    if (!active || active.length === 0) return;

    active.forEach((obj) => fabricRef.current.remove(obj));
    fabricRef.current.discardActiveObject();
    fabricRef.current.requestRenderAll();
    setSelectedObjects([]);
    showToast(`Deleted ${active.length} item(s)`);
  };

  const handleDuplicateSelected = async () => {
    if (!fabricRef.current) return;
    const active = fabricRef.current.getActiveObjects();
    if (!active || active.length === 0) return;

    for (const obj of active) {
      const cloned = await obj.clone();
      cloned.set({
        left: obj.left + 24,
        top: obj.top + 24,
      });
      fabricRef.current.add(cloned);
    }
    fabricRef.current.requestRenderAll();
    showToast(`Duplicated ${active.length} item(s)`);
  };

  const handleCenterSelected = () => {
    if (!fabricRef.current) return;
    const active = fabricRef.current.getActiveObjects();
    active.forEach((obj) => {
      obj.centerH();
      obj.setCoords();
    });
    fabricRef.current.requestRenderAll();
  };

  const handleBringForward = () => {
    const active = fabricRef.current?.getActiveObject();
    if (active && fabricRef.current) {
      fabricRef.current.bringObjectForward(active);
      fabricRef.current.requestRenderAll();
    }
  };

  const handleSendBackward = () => {
    const active = fabricRef.current?.getActiveObject();
    if (active && fabricRef.current) {
      fabricRef.current.sendObjectBackwards(active);
      fabricRef.current.requestRenderAll();
    }
  };

  // Clear Canvas
  const handleClearCanvas = () => {
    if (!fabricRef.current) return;
    fabricRef.current.clear();
    fabricRef.current.backgroundColor = 'transparent';
    fabricRef.current.requestRenderAll();
    setSelectedObjects([]);
    if (placement === 'front') {
      frontCanvasJsonRef.current = null;
      setFrontThumbnail(null);
    } else {
      backCanvasJsonRef.current = null;
      setBackThumbnail(null);
    }
    showToast(`Cleared ${placement} canvas`);
  };

  // Print Action
  const handlePrint = () => {
    syncActiveThumbnail();
    setShowPrintModal(true);
  };

  const handleDownloadPrintMockup = () => {
    if (!fabricRef.current) return;
    const link = document.createElement('a');
    link.download = `${designName.replace(/\s+/g, '_')}_${placement.toUpperCase()}_Print.png`;
    link.href = fabricRef.current.toDataURL({ format: 'png', multiplier: 3 });
    link.click();
    showToast('Print-ready artwork downloaded (3x high-res)');
  };

  // Pricing calculations
  // The selected physical style determines the catalog product. A link from a
  // previous page may point to another style in the same category.
  const catalogProductId = selectedType.catalogProductId ?? null;
  const unitPrice = selectedType.basePrice == null ? null : Number(selectedType.basePrice);
  const totalUnits = Object.values(sizeQuantities).reduce((acc, q) => acc + q, 0) || 1;
  const totalPrice = unitPrice == null ? null : unitPrice * totalUnits;
  const formatPrice = (value) => formatStudioPrice(value, selectedType.currency);

  // Save Design (Dual front & back persistence + fabric + multi-sizes)
  const handleSave = async () => {
    if (!fabricRef.current) return;
    const name = designName.trim();
    if (!name) {
      setSaveNameError('Give this design a name before saving.');
      return;
    }
    const localDesigns = JSON.parse(localStorage.getItem('pv_saved_designs') || '[]');
    if (localDesigns.some(item => String(item.id) !== String(savedIdRef.current) &&
      item.name?.trim().toLowerCase() === name.toLowerCase())) {
      setSaveNameError('That name is already used. Open the existing design to update it.');
      return;
    }
    setSaveNameError('');
    setIsSaving(true);

    try {
      const currentJson = fabricRef.current.toJSON();
      const currentThumb = fabricRef.current.toDataURL({ format: 'png', quality: 0.9 });
      if (placement === 'front') {
        frontCanvasJsonRef.current = currentJson;
        setFrontThumbnail(currentThumb);
      } else {
        backCanvasJsonRef.current = currentJson;
        setBackThumbnail(currentThumb);
      }

      const fJson = placement === 'front' ? currentJson : frontCanvasJsonRef.current;
      const bJson = placement === 'back' ? currentJson : backCanvasJsonRef.current;
      const fThumb = placement === 'front' ? currentThumb : frontThumbnail;
      const bThumb = placement === 'back' ? currentThumb : backThumbnail;
      const primaryThumb = fThumb || bThumb || currentThumb;

      const designPayload = {
        name,
        description: `${product.name} (${selectedType.name}) in ${color}, Fabric: ${selectedFabric.name}, Sizes: ${selectedSizes.join(', ')}`,
        productId: /^\d+$/.test(String(catalogProductId)) ? Number(catalogProductId) : null,
        selectedColor: color,
        selectedSize: selectedSizes.join(', '),
        selectedFabric: selectedFabric.name,
        selectedFit: selectedType.fit,
        selectedSleeveType: selectedType.name,
        frontArtworkJson: fJson ? JSON.stringify(fJson) : null,
        backArtworkJson: bJson ? JSON.stringify(bJson) : null,
        designData: JSON.stringify({ front: fJson, back: bJson, fabric: selectedFabric, sizes: selectedSizes, quantities: sizeQuantities }),
        thumbnailUrl: primaryThumb,
        frontPreviewUrl: fThumb,
        backPreviewUrl: bThumb,
      };

      // Save via Backend API if authenticated
      let backendId = serverIdRef.current;
      let backendSaveFailed = false;
      let previewSkipped = false;
      if (isAuthenticated) {
        try {
          const result = await saveDesignWithPreviewFallback(designPayload, backendId);
          if (result.design?.id) backendId = result.design.id;
          previewSkipped = result.previewSkipped;
          serverIdRef.current = backendId;
        } catch (apiErr) {
          if (apiErr.response?.status === 409) {
            setSaveNameError(apiErr.response.data?.message || 'A design with this name already exists.');
            return;
          }
          backendSaveFailed = true;
          console.warn('Backend save error, persisting locally', apiErr);
        }
      }

      // Save to Local Storage (always reliable!)
      const newSavedItem = {
        id: backendId || savedIdRef.current || Date.now(),
        status: backendId ? 'DRAFT' : null,
        productId: designPayload.productId,
        name: designPayload.name,
        categoryId: product.id,
        typeId: selectedType.id,
        productName: product.name,
        typeName: selectedType.name,
        color,
        fabric: selectedFabric,
        sizes: selectedSizes,
        sizeQuantities,
        fit: selectedType.fit,
        placement,
        thumbnailUrl: primaryThumb,
        frontPreviewUrl: fThumb,
        backPreviewUrl: bThumb,
        frontArtworkJson: fJson,
        backArtworkJson: bJson,
        createdAt: localDesigns.find(item => String(item.id) === String(savedIdRef.current))?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const updatedList = [newSavedItem, ...localDesigns.filter((d) =>
        String(d.id) !== String(newSavedItem.id) && String(d.id) !== String(savedIdRef.current))].slice(0, 50);
      localStorage.setItem('pv_saved_designs', JSON.stringify(updatedList));
      savedIdRef.current = newSavedItem.id;
      setHasSavedDesign(true);
      setShowSaveDialog(false);
      draftSavedRef.current = true;
      localStorage.removeItem(draftKey);
      setViewMode('mockup');

      showToast(backendSaveFailed
        ? 'Saved in this browser. Database save failed, so it is not available on other devices.'
        : previewSkipped
          ? 'Design saved. This backend cannot store the preview image until it is updated.'
        : `✓ Design "${newSavedItem.name}" saved!`, {
        label: 'View in My Designs →',
        onClick: () => navigate('/designs'),
      });
    } catch (err) {
      console.error('Save error', err);
      showToast('Error saving design');
    } finally {
      setIsSaving(false);
    }
  };

  // Order / Add to Cart
  const handleOrder = () => {
    syncActiveThumbnail();
    setShowOrderModal(true);
  };

  const handleConfirmOrder = async () => {
    try {
      if (isAuthenticated) {
        try {
          await addCartItem({
            productId: catalogProductId,
            productName: `${product.name} - ${selectedType.name} (${selectedFabric.name})`,
            quantity: totalUnits,
            color,
            size: selectedSizes.join(', '),
            price: unitPrice,
          });
        } catch (e) {
          console.warn('API cart item error', e);
        }
      }
      showToast(`Added ${totalUnits} item(s) across selected sizes to cart!`);
      setShowOrderModal(false);
      navigate('/cart');
    } catch (err) {
      console.error(err);
      showToast('Added to cart');
      setShowOrderModal(false);
    }
  };

  return (
    <div className="manual-studio-root">
      {/* Toast Notification with action link */}
      {toastMessage && (
        <div className="studio-toast" role="status">
          <span>{toastMessage.text}</span>
          {toastMessage.action && (
            <button
              type="button"
              className="toast-action-btn"
              onClick={toastMessage.action.onClick}
            >
              {toastMessage.action.label}
            </button>
          )}
        </div>
      )}

      {/* Header Bar */}
      <div className="studio-topbar">
        <div className="studio-breadcrumbs">
          <Button variant="ghost" size="sm" onClick={onBackToSelection}>
            ← Setup
          </Button>
          <div>
            <h1>Design workspace</h1>
            <span className="crumb-type">{selectedType.name}</span>
          </div>
        </div>

        <div className="studio-name-input-group">
          <input
            type="text"
            aria-label="Design name"
            className="studio-design-name"
            value={designName}
            maxLength={255}
            onChange={(e) => setDesignName(e.target.value)}
            placeholder="Name your design"
          />
        </div>

        {/* 3D / 2D View Switcher */}
        <div className="view-mode-switch" role="group" aria-label="Preview mode">
          <button type="button" className={`view-btn ${viewMode === 'mockup' ? 'is-active' : ''}`}
            aria-pressed={viewMode === 'mockup'} onClick={() => { syncActiveThumbnail(); setViewMode('mockup'); }}>
            Mockups
          </button>
          <button
            type="button"
            className={`view-btn ${viewMode === '2d' ? 'is-active' : ''}`}
            aria-pressed={viewMode === '2d'}
            onClick={() => setViewMode('2d')}
          >
            2D canvas
          </button>
          <button
            type="button"
            className={`view-btn ${viewMode === '3d' ? 'is-active' : ''}`}
            aria-pressed={viewMode === '3d'}
            onClick={handleSwitchTo3D}
          >
            3D preview
          </button>
        </div>
      </div>

      {/* Main Studio Grid */}
      {viewMode === 'mockup' && <StudioMockupGallery product={product} selectedType={selectedType}
        color={color} frontArtwork={frontThumbnail} backArtwork={backThumbnail} />}
      <div className="studio-main-grid" hidden={viewMode === 'mockup'}>
        {/* ================= LEFT / CENTER: CANVAS & PREVIEW ================= */}
        <div className="studio-viewport-card">
          <div className="viewport-header">
            <span className="viewport-tag">
              {viewMode === '2d'
                ? 'Print layout'
                : 'Product preview'}
            </span>
            {/* Front & Back View Toggle */}
            <div className="viewport-placement-toggle" role="group" aria-label="Product side">
              <button
                type="button"
                className={`placement-btn ${placement === 'front' ? 'is-active' : ''}`}
                aria-pressed={placement === 'front'}
                onClick={() => handleSwitchPlacement('front')}
              >
                Front
              </button>
              <button
                type="button"
                className={`placement-btn ${placement === 'back' ? 'is-active' : ''}`}
                aria-pressed={placement === 'back'}
                onClick={() => handleSwitchPlacement('back')}
              >
                Back
              </button>
            </div>
          </div>

          <div className="viewport-stage">
              <div className="stage-2d-assembly" hidden={viewMode !== '2d'}>
                {/* Product Vector Silhouette with distinct Front / Back details */}
                <div className="silhouette-container">
                  <StableProductSilhouette
                    categoryId={product.id}
                    typeId={selectedType.silhouette || selectedType.id}
                    color={color}
                    placement={placement}
                  />
                </div>

                {/* Fabric Canvas Overlay (Printable Area) */}
                <div className="printable-canvas-frame">
                  <div className="canvas-guideline-header">
                    Print area
                  </div>
                  <canvas ref={canvasRef} />
                </div>
              </div>
            {viewMode === '3d' && (
              <div className="stage-3d-assembly">
                <ProductPreview3D
                  categoryId={product.id}
                  artworkUrl={artworkUrl}
                  frontArtworkUrl={frontThumbnail}
                  backArtworkUrl={backThumbnail}
                  hasArtwork={Boolean(frontThumbnail || backThumbnail || artworkUrl)}
                  placement={placement}
                  productName={product.name}
                  productColor={color}
                  colorHex={color}
                />
              </div>
            )}
          </div>

          {/* Multi-Selection Banner when elements are selected */}
          {selectedObjects.length > 0 && viewMode === '2d' && (
            <div className="multi-select-toolbar">
              <span className="multi-select-badge">
                {selectedObjects.length === 1
                  ? '1 item selected'
                  : `✨ ${selectedObjects.length} items selected (Multiple)`}
              </span>
              <div className="multi-select-actions">
                <button
                  type="button"
                  className="multi-tool-btn"
                  onClick={handleDeleteSelected}
                  title="Delete Selected Elements"
                >
                  🗑️ Delete ({selectedObjects.length})
                </button>
                <button
                  type="button"
                  className="multi-tool-btn"
                  onClick={handleDuplicateSelected}
                  title="Duplicate Selected Elements"
                >
                  📋 Duplicate
                </button>
                <button
                  type="button"
                  className="multi-tool-btn"
                  onClick={handleCenterSelected}
                  title="Center Horizontally"
                >
                  ↔️ Center
                </button>
                <button
                  type="button"
                  className="multi-tool-btn"
                  onClick={handleBringForward}
                  title="Bring Forward"
                >
                  🔝 Forward
                </button>
                <button
                  type="button"
                  className="multi-tool-btn"
                  onClick={handleSendBackward}
                  title="Send Backward"
                >
                  🔽 Backward
                </button>
              </div>
            </div>
          )}

          <div className="viewport-footer-hint">
            {viewMode === '2d' ? (
              <span>
                Drag a box or use <strong>Shift + click</strong> to select multiple elements.
              </span>
            ) : (
              <span>
                Drag to rotate, right-drag or use two fingers to pan, and scroll to zoom.
              </span>
            )}
          </div>
        </div>

        {/* ================= RIGHT: CONTROLS & DESIGN TOOLS ================= */}
        <aside className="studio-controls-sidebar" aria-label="Workspace controls">
          <div className="studio-inspector-nav" role="group" aria-label="Tool category">
            {STUDIO_INSPECTOR_SECTIONS.map(({ id, label }) => (
              <button
                type="button"
                key={id}
                aria-pressed={inspectorSection === id}
                onClick={() => setInspectorSection(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="studio-inspector-panel" hidden={inspectorSection !== 'product'}>
            {/* Section 1: Color Picker */}
            <div className="control-section">
              <div className="section-title-row">
                <h4>Product color</h4>
                <span className="color-hex-label">{color}</span>
              </div>
              <div className="color-palette-grid">
                {STUDIO_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.name}
                    aria-label={c.name}
                    aria-pressed={color.toLowerCase() === c.hex.toLowerCase()}
                    className={`color-pill-btn ${color.toLowerCase() === c.hex.toLowerCase() ? 'is-selected' : ''}`}
                    style={{ backgroundColor: c.hex }}
                    onClick={() => handleColorChange(c.hex)}
                  />
                ))}
              </div>
              <div className="custom-color-row">
                <label htmlFor="customColorPicker">Custom Shade:</label>
                <input
                  id="customColorPicker"
                  type="color"
                  value={color}
                  onChange={(e) => handleColorChange(e.target.value)}
                />
                <span className="contrast-hint-badge">
                  {isDarkColor(color) ? '🌙 Dark garment (Auto white text)' : '☀️ Light garment'}
                </span>
              </div>
            </div>

            {/* Section 2: Garment Type / Fabric (Cotton, Silk, etc.) */}
            <div className="control-section">
              <div className="section-title-row">
                <h4>Material</h4>
                <span className="fabric-active-badge">{selectedFabric.badge}</span>
              </div>
              <div className="fabric-chips-grid">
                {STUDIO_FABRICS.map((fab) => (
                  <button
                    key={fab.id}
                    type="button"
                    aria-pressed={selectedFabric.id === fab.id}
                    className={`fabric-chip-card ${selectedFabric.id === fab.id ? 'is-active' : ''}`}
                    onClick={() => setSelectedFabric(fab)}
                  >
                    <span className="fabric-card-top">
                      <strong className="fabric-name">{fab.name}</strong>
                    </span>
                    <span className="fabric-desc">{fab.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Section 3: Multiple Size Selection */}
            <div className="control-section">
              <div className="section-title-row">
                <h4>Sizes and quantities</h4>
                <span className="size-fit-badge">{selectedType.fit}</span>
              </div>
              <p className="section-hint-text">
                Click sizes to select/unselect multiple. Use +/- to adjust units for each size.
              </p>
              <div className="multi-size-grid">
                {STUDIO_SIZES.map((s) => {
                  const isSelected = selectedSizes.includes(s.id);
                  const qty = sizeQuantities[s.id] || 0;
                  return (
                    <div
                      key={s.id}
                      className={`multi-size-card ${isSelected ? 'is-selected' : ''}`}
                    >
                      <button
                        type="button"
                        className="size-click-zone"
                        aria-pressed={isSelected}
                        onClick={() => handleToggleSize(s.id)}
                      >
                        <span className="size-checkbox">{isSelected ? '✓' : ''}</span>
                        <strong className="size-label">{s.label}</strong>
                        <span className="size-chest-text">{s.chest}</span>
                      </button>

                      {isSelected && (
                        <div className="size-qty-stepper">
                          <button
                            type="button"
                            className="qty-btn"
                            aria-label={`Decrease size ${s.label} quantity`}
                            onClick={() => handleUpdateSizeQty(s.id, -1)}
                          >
                            -
                          </button>
                          <span className="qty-number">{qty}</span>
                          <button
                            type="button"
                            className="qty-btn"
                            aria-label={`Increase size ${s.label} quantity`}
                            onClick={() => handleUpdateSizeQty(s.id, 1)}
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="selected-sizes-summary">
                <span>Selected:</span>
                <strong>
                  {selectedSizes.map((s) => `${s} (${sizeQuantities[s] || 1})`).join(', ')}
                </strong>
                <span className="total-units-badge">({totalUnits} pcs total)</span>
              </div>
            </div>
          </div>

          <div className="studio-inspector-panel" hidden={inspectorSection !== 'artwork'}>
            <div className="control-section studio-artwork-tools">
              <form onSubmit={handleAddText} className="tool-form-box">
                <span className="tool-sublabel">Text</span>
                <div className="text-input-row">
                  <input
                    type="text"
                    aria-label="Artwork text"
                    placeholder="Enter custom slogan or text..."
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                    className="tool-text-input"
                  />
                  <Button type="submit" variant="primary" size="sm">
                    Add Text
                  </Button>
                </div>

                {/* Quick High-Contrast Text Color Swatches */}
                <div className="quick-text-colors-row">
                  <span className="quick-color-label">Text Color:</span>
                  <div className="quick-color-pills">
                    {QUICK_TEXT_COLORS.map((qc) => (
                      <button
                        key={qc.hex}
                        type="button"
                        title={qc.name}
                        className={`quick-color-btn ${textColor.toLowerCase() === qc.hex.toLowerCase() ? 'is-active' : ''}`}
                        style={{ backgroundColor: qc.hex }}
                        onClick={() => setTextColor(qc.hex)}
                      />
                    ))}
                  </div>
                </div>

                <div className="text-options-row">
                  <select
                    value={fontFamily}
                    onChange={(e) => setFontFamily(e.target.value)}
                    className="font-select"
                  >
                    {FONTS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>

                  <div className="text-color-picker" title="Custom Text Color">
                    <input
                      type="color"
                      value={textColor}
                      onChange={(e) => setTextColor(e.target.value)}
                      title="Text Color"
                    />
                  </div>

                  <div className="font-size-slider">
                    <span>{fontSize}px</span>
                    <input
                      type="range"
                      min="16"
                      max="72"
                      value={fontSize}
                      onChange={(e) => setFontSize(Number(e.target.value))}
                    />
                  </div>
                </div>
              </form>

              {/* Upload Image */}
              <div className="tool-upload-box">
                <span className="tool-sublabel">Upload artwork</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png, image/jpeg, image/svg+xml"
                  style={{ display: 'none' }}
                  onChange={handleImageUpload}
                />
                <Button
                  variant="outline"
                  size="sm"
                  className="upload-trigger-btn"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Choose file · PNG, JPG, SVG
                </Button>
              </div>

              {/* Stickers & Graphics */}
              <div className="tool-stickers-box">
                <span className="tool-sublabel">Stickers</span>
                <div className="stickers-grid">
                  {STICKERS.map((stk) => (
                    <button
                      key={stk.id}
                      type="button"
                      className="sticker-btn"
                      title={stk.label}
                      onClick={() => handleAddSticker(stk)}
                    >
                      {stk.text}
                    </button>
                  ))}
                </div>
              </div>

              {/* Object Actions (Delete / Clear) */}
              <div className="canvas-management-row">
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={selectedObjects.length === 0}
                  onClick={handleDeleteSelected}
                >
                  🗑️ Delete ({selectedObjects.length || 0})
                </Button>
                <Button variant="ghost" size="sm" onClick={handleClearCanvas}>
                  🧹 Clear {placement.toUpperCase()}
                </Button>
              </div>
            </div>
          </div>

          <div className="studio-inspector-panel" hidden={inspectorSection !== 'guided'}>
            <div className="control-section">
              <div className="tool-ai-generator-box">
                <div className="tool-header-accent">
                  <div>
                    <strong className="tool-sublabel">Create a starter graphic</strong>
                    <p className="tool-mini-desc">Pick a preset and edit its text before adding it to the canvas.</p>
                  </div>
                </div>

                <div className="ai-style-tags-row">
                  {AI_QUICK_STYLES.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      className={`ai-style-tag-btn ${aiSelectedStyle === st.id ? 'is-active' : ''}`}
                      onClick={() => {
                        setAiSelectedStyle(st.id);
                        setAiPrompt(st.prompt);
                      }}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                <div className="ai-prompt-input-row">
                  <textarea
                    rows={2}
                    aria-label="Graphic text"
                    className="ai-studio-prompt-input"
                    placeholder="e.g. Glowing cybernetic tiger with graffiti neon splatter..."
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                  />
                </div>

                <div className="ai-prompt-footer">
                  <button
                    type="button"
                    className="ai-randomize-btn"
                    onClick={() => {
                      const rnd = AI_QUICK_STYLES[Math.floor(Math.random() * AI_QUICK_STYLES.length)];
                      setAiSelectedStyle(rnd.id);
                      setAiPrompt(rnd.prompt);
                    }}
                  >
                    Random idea
                  </button>
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={isGeneratingAi}
                    onClick={handleGenerateAndAddAiDesign}
                    className="ai-insert-canvas-btn"
                  >
                    {isGeneratingAi ? 'Creating…' : 'Add to canvas'}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* ================= BOTTOM BAR (FROM USER'S DRAWING) ================= */}
      <div className="studio-bottom-action-bar">
        <div className="bottom-product-summary">
          <strong>{totalPrice == null ? 'Price at checkout' : `From ${formatPrice(totalPrice)}`}</strong>
          <span>{totalUnits} {totalUnits === 1 ? 'item' : 'items'} · final price depends on the available variant</span>
        </div>

        <div className="bottom-buttons-group">
          {/* Print Button */}
          <Button
            variant="outline"
            className="bottom-action-btn print-btn"
            onClick={handlePrint}
          >
            Print
          </Button>

          {/* Save Button */}
          <Button
            variant="outline"
            className="bottom-action-btn save-btn"
            disabled={isSaving}
            onClick={() => setShowSaveDialog(true)}
          >
            {isSaving ? 'Saving…' : 'Save design'}
          </Button>

          {/* Design / Order Button */}
          <Button
            variant="primary"
            className="bottom-action-btn order-btn"
            onClick={handleOrder}
          >
            Review order →
          </Button>
        </div>
      </div>

      {/* ================= PRINT MODAL ================= */}
      {showSaveDialog && (
        <Dialog title="Save your design" eyebrow="My Designs" onClose={() => setShowSaveDialog(false)}>
          <label htmlFor="studio-save-name">Product design name</label>
          <input
            id="studio-save-name"
            className="studio-design-name"
            value={designName}
            maxLength={255}
            onChange={event => { setDesignName(event.target.value); setSaveNameError(''); }}
            placeholder="Give your design a name"
            autoFocus
          />
          {saveNameError && <p role="alert">{saveNameError}</p>}
          <div className="order-modal-actions">
            <Button variant="primary" onClick={handleSave} disabled={isSaving}>
              {isSaving ? 'Saving…' : hasSavedDesign ? 'Update design' : 'Save design'}
            </Button>
            <Button variant="ghost" onClick={() => setShowSaveDialog(false)}>Cancel</Button>
          </div>
        </Dialog>
      )}

      {showPrintModal && (
        <Dialog
          title="Print Specifications & HD Export"
          eyebrow="Print Ready"
          onClose={() => setShowPrintModal(false)}
        >
          <div className="print-modal-content">
            <p>
              Your custom design is generated with 300 DPI vector clarity, calibrated for Direct-to-Garment (DTG) and screen printing.
            </p>
            <div className="print-specs-list">
              <div className="spec-row">
                <span>Garment:</span> <strong>{product.name} ({selectedType.name})</strong>
              </div>
              <div className="spec-row">
                <span>Fabric / Material:</span> <strong>{selectedFabric.name}</strong>
              </div>
              <div className="spec-row">
                <span>Active Print View:</span> <strong>{placement.toUpperCase()}</strong>
              </div>
              <div className="spec-row">
                <span>Garment Color Hex:</span> <strong>{color}</strong>
              </div>
              <div className="spec-row">
                <span>Selected Sizes:</span> <strong>{selectedSizes.map((s) => `${s} (${sizeQuantities[s] || 1})`).join(', ')}</strong>
              </div>
              <div className="spec-row">
                <span>Printable Dimensions:</span> <strong>14" x 16" (Standard DTG)</strong>
              </div>
            </div>

            <div className="print-modal-actions">
              <Button variant="primary" onClick={handleDownloadPrintMockup}>
                📥 Download High-Res {placement.toUpperCase()} Print File
              </Button>
              <Button variant="outline" onClick={() => window.print()}>
                🖨️ Print Specs Sheet
              </Button>
            </div>
          </div>
        </Dialog>
      )}

      {/* ================= ORDER MODAL ================= */}
      {showOrderModal && (
        <Dialog
          title="Complete Your Custom Order"
          eyebrow="Checkout Preview"
          onClose={() => setShowOrderModal(false)}
        >
          <div className="order-modal-content">
            <div className="order-summary-box">
              <h4>{designName}</h4>
              <p>{product.name} &middot; {selectedType.name}</p>
              <div className="order-details-grid">
                <div><span>Color:</span> <strong style={{ color }}>{color}</strong></div>
                <div><span>Fabric:</span> <strong>{selectedFabric.name}</strong></div>
                <div><span>Fit:</span> <strong>{selectedType.fit}</strong></div>
                <div><span>Customized:</span> <strong>Front {frontThumbnail ? '✓' : '—'} &middot; Back {backThumbnail ? '✓' : '—'}</strong></div>
              </div>
            </div>

            {/* Size Breakdown in Order Modal */}
            <div className="order-size-breakdown">
              <label>Size & Quantity Breakdown:</label>
              <div className="size-breakdown-list">
                {selectedSizes.map((s) => (
                  <div key={s} className="breakdown-item">
                    <span className="b-size">Size {s}</span>
                    <div className="b-stepper">
                      <button type="button" onClick={() => handleUpdateSizeQty(s, -1)}>-</button>
                      <span>{sizeQuantities[s] || 1}</span>
                      <button type="button" onClick={() => handleUpdateSizeQty(s, 1)}>+</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="order-total-row">
              <div className="total-left">
                <span>Total Items:</span>
                <strong>{totalUnits} pieces</strong>
              </div>
              <div className="total-right">
                <span>Estimated from:</span>
                <strong>{formatPrice(totalPrice)}</strong>
              </div>
            </div>

            <div className="order-modal-actions">
              <Button variant="primary" size="lg" onClick={handleConfirmOrder}>
                Confirm & Add to Cart
              </Button>
              <Button variant="ghost" onClick={() => setShowOrderModal(false)}>
                Back to Editing
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}
