import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  ActiveSelection,
  Canvas,
  Circle,
  FabricImage,
  Rect,
  Textbox,
  Triangle,
} from 'fabric';
import ProductImage from '../marketplace/ProductImage';
import { FONT_OPTIONS } from './designTools';
import './DesignCanvas.css';

const CANVAS_SIZE = 600;
const MAX_HISTORY = 60;
const CANVAS_FONT = "'Segoe UI', Arial, sans-serif";
const ZOOM_MIN = 0.5;
const ZOOM_MAX = 3;

const PRINT_AREA = { left: 60, top: 60, width: 480, height: 480 };

const OBJECT_CONTROLS = {
  borderColor: '#0f766e',
  cornerColor: '#ffffff',
  cornerStrokeColor: '#0f766e',
  cornerStyle: 'circle',
  cornerSize: 13,
  transparentCorners: false,
  padding: 5,
  borderScaleFactor: 1.4,
};

const SHAPE_LABELS = {
  rect: 'Rectangle',
  circle: 'Circle',
  triangle: 'Triangle',
};

function serializeCanvas(canvas) {
  return JSON.stringify(canvas.toObject(['cmLabel']));
}

function isTextObject(object) {
  return ['textbox', 'i-text', 'text'].includes(object?.type);
}

function getObjectKind(object) {
  if (isTextObject(object)) return 'text';
  if (object?.type === 'image') return 'image';
  return 'shape';
}

function getObjectLabel(object, index) {
  if (isTextObject(object)) {
    const text = String(object.text || '').trim().replace(/\s+/g, ' ');
    if (text) {
      return text.length > 42 ? `${text.slice(0, 42)}…` : text;
    }
    return `Text ${index + 1}`;
  }

  if (object?.cmLabel) return String(object.cmLabel);
  if (object?.type === 'image') return `Image ${index + 1}`;
  if (SHAPE_LABELS[object?.type]) return `${SHAPE_LABELS[object.type]} ${index + 1}`;
  return `${object?.type || 'Element'} ${index + 1}`;
}

function isEditableTarget(target) {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) ||
    Boolean(target.closest('[contenteditable="true"]'))
  );
}

function getColorPreviewStyle(colorHex) {
  return colorHex ? { backgroundColor: colorHex } : undefined;
}

function isOutsidePrintArea(object) {
  if (!object) return false;
  const bounds = object.getBoundingRect();
  const tolerance = 0.5;
  return (
    bounds.left < PRINT_AREA.left - tolerance ||
    bounds.top < PRINT_AREA.top - tolerance ||
    bounds.left + bounds.width > PRINT_AREA.left + PRINT_AREA.width + tolerance ||
    bounds.top + bounds.height > PRINT_AREA.top + PRINT_AREA.height + tolerance
  );
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function createBadgeTemplate() {
  const ink = '#12211f';
  const paper = '#f2e8d5';
  const gold = '#c9a227';

  const outer = new Circle({
    left: 300,
    top: 292,
    radius: 104,
    originX: 'center',
    originY: 'center',
    fill: ink,
    strokeWidth: 0,
    ...OBJECT_CONTROLS,
  });
  outer.cmLabel = 'Badge circle';

  const ring = new Circle({
    left: 300,
    top: 292,
    radius: 90,
    originX: 'center',
    originY: 'center',
    fill: 'transparent',
    stroke: gold,
    strokeWidth: 2,
    strokeDashArray: [5, 5],
    selectable: true,
    ...OBJECT_CONTROLS,
  });
  ring.cmLabel = 'Badge ring';

  const title = new Textbox('YOUR BRAND', {
    left: 300,
    top: 278,
    width: 168,
    originX: 'center',
    originY: 'center',
    fontFamily: CANVAS_FONT,
    fontSize: 27,
    fontWeight: 800,
    fill: paper,
    textAlign: 'center',
    charSpacing: 80,
    ...OBJECT_CONTROLS,
  });
  title.cmLabel = 'Badge title';

  const subtitle = new Textbox('EST. 2026', {
    left: 300,
    top: 318,
    width: 150,
    originX: 'center',
    originY: 'center',
    fontFamily: CANVAS_FONT,
    fontSize: 14,
    fontWeight: 600,
    fill: gold,
    textAlign: 'center',
    charSpacing: 120,
    ...OBJECT_CONTROLS,
  });
  subtitle.cmLabel = 'Badge subtitle';

  return [outer, ring, title, subtitle];
}

function createQuoteTemplate() {
  const quoteMark = new Textbox('“', {
    left: 300,
    top: 226,
    width: 220,
    originX: 'center',
    originY: 'center',
    fontFamily: 'Georgia, serif',
    fontSize: 112,
    fontWeight: 700,
    fill: '#c9a227',
    textAlign: 'center',
    ...OBJECT_CONTROLS,
  });
  quoteMark.cmLabel = 'Quote mark';

  const quote = new Textbox('Make it mean something.', {
    left: 300,
    top: 312,
    width: 340,
    originX: 'center',
    originY: 'center',
    fontFamily: 'Georgia, serif',
    fontSize: 34,
    fontWeight: 600,
    fontStyle: 'italic',
    fill: '#12211f',
    textAlign: 'center',
    lineHeight: 1.15,
    ...OBJECT_CONTROLS,
  });
  quote.cmLabel = 'Quote text';

  const attribution = new Textbox('YOUR NAME HERE', {
    left: 300,
    top: 374,
    width: 260,
    originX: 'center',
    originY: 'center',
    fontFamily: CANVAS_FONT,
    fontSize: 13,
    fontWeight: 700,
    fill: '#5c6b66',
    textAlign: 'center',
    charSpacing: 140,
    ...OBJECT_CONTROLS,
  });
  attribution.cmLabel = 'Quote attribution';

  return [quoteMark, quote, attribution];
}

function createMonogramTemplate() {
  const frame = new Rect({
    left: 300,
    top: 300,
    width: 218,
    height: 218,
    originX: 'center',
    originY: 'center',
    fill: '#f2e8d5',
    stroke: '#12211f',
    strokeWidth: 4,
    rx: 4,
    ry: 4,
    ...OBJECT_CONTROLS,
  });
  frame.cmLabel = 'Monogram frame';

  const inner = new Rect({
    left: 300,
    top: 300,
    width: 190,
    height: 190,
    originX: 'center',
    originY: 'center',
    fill: 'transparent',
    stroke: '#c9a227',
    strokeWidth: 1.5,
    ...OBJECT_CONTROLS,
  });
  inner.cmLabel = 'Monogram inner frame';

  const initials = new Textbox('CM', {
    left: 300,
    top: 300,
    width: 180,
    originX: 'center',
    originY: 'center',
    fontFamily: 'Georgia, serif',
    fontSize: 92,
    fontWeight: 700,
    fill: '#12211f',
    textAlign: 'center',
    ...OBJECT_CONTROLS,
  });
  initials.cmLabel = 'Monogram initials';

  return [frame, inner, initials];
}

const DesignCanvas = forwardRef(function DesignCanvas(
  {
    initialCanvasJson,
    preview,
    placement = 'front',
    onDirtyChange,
    onSaveRequest,
    onArtworkChange,
    disabled = false,
  },
  ref,
) {
  const stageRef = useRef(null);
  const canvasElementRef = useRef(null);
  const fabricRef = useRef(null);
  const historyRef = useRef([]);
  const historyIndexRef = useRef(-1);
  const cleanSnapshotRef = useRef('');
  const restoringRef = useRef(false);
  const batchRef = useRef(false);
  const loadErrorRef = useRef(false);
  const layerIdMapRef = useRef(new WeakMap());
  const nextLayerIdRef = useRef(0);
  const callbacksRef = useRef({ onDirtyChange, onSaveRequest, onArtworkChange });
  const disabledRef = useRef(disabled);
  const zoomRef = useRef(1);
  const panRef = useRef({ x: 0, y: 0 });
  const panModeRef = useRef(false);
  const applyViewportRef = useRef(() => {});
  const artworkTimerRef = useRef(null);
  const duplicatingRef = useRef(false);

  const [isReady, setIsReady] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [selectionInfo, setSelectionInfo] = useState(null);
  const [layers, setLayers] = useState([]);
  const [selectedLayerIds, setSelectedLayerIds] = useState([]);
  const [objectCount, setObjectCount] = useState(0);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [panMode, setPanMode] = useState(false);
  const [viewTransform, setViewTransform] = useState({ scale: 0, tx: 0, ty: 0 });
  const [notice, setNotice] = useState('');

  useEffect(() => {
    callbacksRef.current = { onDirtyChange, onSaveRequest, onArtworkChange };
  }, [onDirtyChange, onSaveRequest, onArtworkChange]);

  useEffect(() => {
    disabledRef.current = disabled;
  }, [disabled]);

  useEffect(() => {
    return () => {
      if (artworkTimerRef.current) window.clearTimeout(artworkTimerRef.current);
    };
  }, []);

  const getLayerId = useCallback((object) => {
    if (!layerIdMapRef.current.has(object)) {
      nextLayerIdRef.current += 1;
      layerIdMapRef.current.set(object, nextLayerIdRef.current);
    }
    return layerIdMapRef.current.get(object);
  }, []);

  const listLayers = useCallback(
    (canvas) => {
      const items = canvas.getObjects().map((object, index) => ({
        id: getLayerId(object),
        object,
        label: getObjectLabel(object, index),
        kind: getObjectKind(object),
        index,
      }));
      return items.reverse();
    },
    [getLayerId],
  );

  const getArtworkDataUrl = useCallback(() => {
    const canvas = fabricRef.current;
    if (!canvas || loadErrorRef.current) return null;

    const previousViewport = [...canvas.viewportTransform];
    const previousWidth = canvas.getWidth();
    const previousHeight = canvas.getHeight();

    try {
      canvas.setDimensions({ width: CANVAS_SIZE, height: CANVAS_SIZE });
      canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
      const element = canvas.toCanvasElement(1.5, {
        left: PRINT_AREA.left,
        top: PRINT_AREA.top,
        width: PRINT_AREA.width,
        height: PRINT_AREA.height,
      });
      return element.toDataURL('image/png');
    } catch {
      return null;
    } finally {
      canvas.setDimensions({ width: previousWidth, height: previousHeight });
      canvas.setViewportTransform(previousViewport);
      canvas.requestRenderAll();
    }
  }, []);

  const scheduleArtworkChange = useCallback(() => {
    if (!callbacksRef.current.onArtworkChange) return;
    if (artworkTimerRef.current) window.clearTimeout(artworkTimerRef.current);
    artworkTimerRef.current = window.setTimeout(() => {
      artworkTimerRef.current = null;
      const dataUrl = getArtworkDataUrl();
      if (dataUrl) {
        callbacksRef.current.onArtworkChange?.(dataUrl, {
          objectCount: fabricRef.current?.getObjects().length ?? 0,
        });
      }
    }, 160);
  }, [getArtworkDataUrl]);

  const describeSelection = useCallback((canvas) => {
    const activeObjects = canvas.getActiveObjects();
    if (activeObjects.length === 0) return null;

    const single = activeObjects.length === 1 ? activeObjects[0] : null;
    const active = canvas.getActiveObject();
    const index = single ? canvas.getObjects().indexOf(single) : -1;
    const fill = typeof single?.fill === 'string' ? single.fill : '#12211f';

    return {
      count: activeObjects.length,
      isSingle: Boolean(single),
      kind: single ? getObjectKind(single) : 'selection',
      label: single
        ? getObjectLabel(single, Math.max(0, index))
        : `${activeObjects.length} elements selected`,
      text: isTextObject(single) ? String(single.text || '') : '',
      fontFamily: isTextObject(single) ? single.fontFamily : FONT_OPTIONS[0].value,
      fontSize: isTextObject(single) ? Math.round(single.fontSize || 40) : 40,
      fill,
      opacity: active ? Number(active.opacity ?? 1) : 1,
      textAlign: isTextObject(single) ? single.textAlign || 'center' : 'center',
      fontWeight: isTextObject(single) ? single.fontWeight : 400,
      fontStyle: isTextObject(single) ? single.fontStyle : 'normal',
      outOfBounds: isOutsidePrintArea(active),
    };
  }, []);

  const updateSelectionState = useCallback(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    const activeObjects = canvas.getActiveObjects();
    setSelectionInfo(describeSelection(canvas));
    setSelectedLayerIds(activeObjects.map((object) => getLayerId(object)));
    setLayers(listLayers(canvas));
    setObjectCount(canvas.getObjects().length);
  }, [describeSelection, getLayerId, listLayers]);

  const refreshDirtyState = useCallback(() => {
    const canvas = fabricRef.current;
    if (!canvas || restoringRef.current) return;

    const snapshot = serializeCanvas(canvas);
    callbacksRef.current.onDirtyChange?.(snapshot !== cleanSnapshotRef.current);
    setLayers(listLayers(canvas));
    setSelectionInfo(describeSelection(canvas));
    scheduleArtworkChange();
  }, [describeSelection, listLayers, scheduleArtworkChange]);

  const commitHistory = useCallback(() => {
    const canvas = fabricRef.current;
    if (!canvas || restoringRef.current) return;

    const snapshot = serializeCanvas(canvas);
    const history = historyRef.current;
    const currentIndex = historyIndexRef.current;

    if (history[currentIndex] !== snapshot) {
      const next = history.slice(0, currentIndex + 1);
      next.push(snapshot);
      if (next.length > MAX_HISTORY) {
        next.shift();
      }
      historyRef.current = next;
      historyIndexRef.current = next.length - 1;
    }

    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(historyIndexRef.current < historyRef.current.length - 1);
    setLayers(listLayers(canvas));
    setObjectCount(canvas.getObjects().length);
    setSelectionInfo(describeSelection(canvas));
    callbacksRef.current.onDirtyChange?.(
      serializeCanvas(canvas) !== cleanSnapshotRef.current,
    );
    scheduleArtworkChange();
  }, [describeSelection, listLayers, scheduleArtworkChange]);

  const restoreSnapshot = useCallback(
    async (index) => {
      const canvas = fabricRef.current;
      const snapshot = historyRef.current[index];
      if (!canvas || !snapshot || restoringRef.current) return;

      restoringRef.current = true;
      try {
        await canvas.loadFromJSON(JSON.parse(snapshot));
        canvas.getObjects().forEach((object) => object.set(OBJECT_CONTROLS));
        canvas.discardActiveObject();
        canvas.requestRenderAll();
        historyIndexRef.current = index;
        setCanUndo(index > 0);
        setCanRedo(index < historyRef.current.length - 1);
        setSelectedLayerIds([]);
        setSelectionInfo(null);
        setLayers(listLayers(canvas));
        setObjectCount(canvas.getObjects().length);
        callbacksRef.current.onDirtyChange?.(snapshot !== cleanSnapshotRef.current);
        scheduleArtworkChange();
      } catch {
        setLoadError('We could not restore that canvas state. Reload the page to continue.');
        loadErrorRef.current = true;
      } finally {
        restoringRef.current = false;
      }
    },
    [listLayers, scheduleArtworkChange],
  );

  const undo = useCallback(() => {
    if (disabledRef.current || historyIndexRef.current <= 0 || restoringRef.current) return;
    restoreSnapshot(historyIndexRef.current - 1);
  }, [restoreSnapshot]);

  const redo = useCallback(() => {
    if (
      disabledRef.current ||
      historyIndexRef.current >= historyRef.current.length - 1 ||
      restoringRef.current
    ) {
      return;
    }
    restoreSnapshot(historyIndexRef.current + 1);
  }, [restoreSnapshot]);

  const addText = useCallback(
    ({ text, fontSize, color }) => {
      const canvas = fabricRef.current;
      if (disabledRef.current) return null;
      if (!canvas || loadErrorRef.current) {
        throw new Error('The canvas is not ready. Reload the page and try again.');
      }

      const count = canvas.getObjects().length;
      const textbox = new Textbox(String(text).trim(), {
        left: CANVAS_SIZE / 2,
        top: CANVAS_SIZE / 2 + ((count % 3) - 1) * 26,
        width: 340,
        originX: 'center',
        originY: 'center',
        fontFamily: CANVAS_FONT,
        fontSize: Number(fontSize) || 40,
        fontWeight: 600,
        fill: color || '#12211f',
        textAlign: 'center',
        splitByGrapheme: true,
        ...OBJECT_CONTROLS,
      });

      canvas.add(textbox);
      canvas.setActiveObject(textbox);
      canvas.requestRenderAll();
      updateSelectionState();
      commitHistory();
      return textbox;
    },
    [commitHistory, updateSelectionState],
  );

  const addImage = useCallback(
    async ({ dataUrl, label }) => {
      const canvas = fabricRef.current;
      if (disabledRef.current) return null;
      if (!canvas || loadErrorRef.current) {
        throw new Error('The canvas is not ready. Reload the page and try again.');
      }

      let image;
      try {
        image = await FabricImage.fromURL(dataUrl);
      } catch {
        throw new Error('This image could not be added to the canvas. Try a different file.');
      }

      if (!fabricRef.current) return null;

      const width = image.width || 1;
      const height = image.height || 1;
      const fit = Math.min((CANVAS_SIZE * 0.68) / width, (CANVAS_SIZE * 0.68) / height, 1);
      const count = canvas.getObjects().length;

      image.set({
        left: CANVAS_SIZE / 2,
        top: CANVAS_SIZE / 2 + ((count % 3) - 1) * 20,
        originX: 'center',
        originY: 'center',
        scaleX: fit,
        scaleY: fit,
        cmLabel: label || 'Uploaded image',
        ...OBJECT_CONTROLS,
      });

      canvas.add(image);
      canvas.setActiveObject(image);
      canvas.requestRenderAll();
      updateSelectionState();
      commitHistory();
      return image;
    },
    [commitHistory, updateSelectionState],
  );

  const addShape = useCallback(
    (shape) => {
      const canvas = fabricRef.current;
      if (disabledRef.current) return null;
      if (!canvas || loadErrorRef.current) {
        throw new Error('The canvas is not ready. Reload the page and try again.');
      }

      const count = canvas.getObjects().length;
      const offset = ((count % 4) - 1.5) * 18;
      const common = {
        left: CANVAS_SIZE / 2 + offset,
        top: CANVAS_SIZE / 2 + offset,
        originX: 'center',
        originY: 'center',
        fill: '#167d78',
        ...OBJECT_CONTROLS,
      };

      let object;
      if (shape === 'circle') {
        object = new Circle({ ...common, radius: 82 });
        object.cmLabel = 'Circle';
      } else if (shape === 'triangle') {
        object = new Triangle({ ...common, width: 168, height: 148 });
        object.cmLabel = 'Triangle';
      } else {
        object = new Rect({ ...common, width: 172, height: 132, rx: 16, ry: 16 });
        object.cmLabel = 'Rectangle';
      }

      canvas.add(object);
      canvas.setActiveObject(object);
      canvas.requestRenderAll();
      updateSelectionState();
      commitHistory();
      return object;
    },
    [commitHistory, updateSelectionState],
  );

  const addTemplate = useCallback(
    (templateId) => {
      const canvas = fabricRef.current;
      if (disabledRef.current) return null;
      if (!canvas || loadErrorRef.current) {
        throw new Error('The canvas is not ready. Reload the page and try again.');
      }

      let objects;
      if (templateId === 'quote') objects = createQuoteTemplate();
      else if (templateId === 'monogram') objects = createMonogramTemplate();
      else objects = createBadgeTemplate();

      batchRef.current = true;
      try {
        canvas.add(...objects);
      } finally {
        batchRef.current = false;
      }

      const selection = new ActiveSelection(objects, { canvas });
      canvas.setActiveObject(selection);
      canvas.requestRenderAll();
      updateSelectionState();
      commitHistory();
      setNotice(`${objects.length} template elements added. Select one to fine-tune it.`);
      return selection;
    },
    [commitHistory, updateSelectionState],
  );

  const removeObjects = useCallback(
    (objects) => {
      const canvas = fabricRef.current;
      if (disabledRef.current || !canvas || objects.length === 0) return;

      batchRef.current = true;
      try {
        objects.forEach((object) => canvas.remove(object));
        canvas.discardActiveObject();
      } finally {
        batchRef.current = false;
      }

      canvas.requestRenderAll();
      updateSelectionState();
      commitHistory();
    },
    [commitHistory, updateSelectionState],
  );

  const deleteSelected = useCallback(() => {
    const canvas = fabricRef.current;
    if (!canvas || loadErrorRef.current) return;
    removeObjects(canvas.getActiveObjects());
  }, [removeObjects]);

  const deleteLayer = useCallback(
    (object) => {
      if (!object || loadErrorRef.current) return;
      removeObjects([object]);
    },
    [removeObjects],
  );

  const selectLayer = useCallback(
    (object) => {
      const canvas = fabricRef.current;
      if (!canvas || !object || loadErrorRef.current) return;
      canvas.discardActiveObject();
      canvas.setActiveObject(object);
      canvas.requestRenderAll();
      updateSelectionState();
    },
    [updateSelectionState],
  );

  const deselectAll = useCallback(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    canvas.discardActiveObject();
    canvas.requestRenderAll();
    updateSelectionState();
  }, [updateSelectionState]);

  const duplicateSelected = useCallback(async () => {
    const canvas = fabricRef.current;
    if (disabledRef.current || !canvas || loadErrorRef.current || duplicatingRef.current) return;

    const objects = canvas.getActiveObjects();
    if (objects.length === 0) return;

    duplicatingRef.current = true;
    try {
      const sources = [...objects];
      canvas.discardActiveObject();
      const clones = [];
      for (const source of sources) {
        const clone = await source.clone(['cmLabel']);
        clone.set({
          left: (source.left || 0) + 24,
          top: (source.top || 0) + 24,
          ...OBJECT_CONTROLS,
        });
        clones.push(clone);
      }

      if (!fabricRef.current) return;
      canvas.add(...clones);
      if (clones.length === 1) {
        canvas.setActiveObject(clones[0]);
      } else {
        canvas.setActiveObject(new ActiveSelection(clones, { canvas }));
      }
      canvas.requestRenderAll();
      updateSelectionState();
      commitHistory();
    } catch {
      setNotice('The selected elements could not be duplicated.');
    } finally {
      duplicatingRef.current = false;
    }
  }, [commitHistory, updateSelectionState]);

  const clearCanvas = useCallback(() => {
    const canvas = fabricRef.current;
    if (disabledRef.current || !canvas || loadErrorRef.current) return;
    const confirmed = window.confirm(
      'Remove every element from the canvas? You can undo this action.',
    );
    if (!confirmed) return;
    removeObjects(canvas.getObjects());
  }, [removeObjects]);

  const clearAll = useCallback(() => {
    const canvas = fabricRef.current;
    if (disabledRef.current || !canvas || loadErrorRef.current) return;
    if (canvas.getObjects().length === 0) return;
    removeObjects(canvas.getObjects());
  }, [removeObjects]);

  const applySelectedProps = useCallback(
    (patch) => {
      const canvas = fabricRef.current;
      const object = canvas?.getActiveObject();
      if (!canvas || !object) return;
      object.set(patch);
      object.setCoords();
      canvas.requestRenderAll();
      updateSelectionState();
      commitHistory();
    },
    [commitHistory, updateSelectionState],
  );

  const centerSelection = useCallback(
    (axis) => {
      const canvas = fabricRef.current;
      const object = canvas?.getActiveObject();
      if (!canvas || !object) return;

      const bounds = object.getBoundingRect();
      const targetX = PRINT_AREA.left + PRINT_AREA.width / 2;
      const targetY = PRINT_AREA.top + PRINT_AREA.height / 2;
      const deltaX = axis === 'horizontal' ? targetX - (bounds.left + bounds.width / 2) : 0;
      const deltaY = axis === 'vertical' ? targetY - (bounds.top + bounds.height / 2) : 0;

      object.set({
        left: (object.left || 0) + deltaX,
        top: (object.top || 0) + deltaY,
      });
      object.setCoords();
      canvas.requestRenderAll();
      updateSelectionState();
      commitHistory();
    },
    [commitHistory, updateSelectionState],
  );

  const moveLayer = useCallback(
    (layer, direction) => {
      const canvas = fabricRef.current;
      if (disabledRef.current || !canvas || !layer?.object) return;
      const objects = canvas.getObjects();
      const index = objects.indexOf(layer.object);
      if (index === -1) return;

      const nextIndex =
        direction === 'up' ? Math.min(objects.length - 1, index + 1) : Math.max(0, index - 1);
      if (nextIndex === index) return;

      canvas.moveObjectTo(layer.object, nextIndex);
      canvas.requestRenderAll();
      updateSelectionState();
      commitHistory();
    },
    [commitHistory, updateSelectionState],
  );

  const moveLayerToEdge = useCallback(
    (layer, edge) => {
      const canvas = fabricRef.current;
      if (disabledRef.current || !canvas || !layer?.object) return;
      const objects = canvas.getObjects();
      const index = objects.indexOf(layer.object);
      const targetIndex = edge === 'front' ? objects.length - 1 : 0;
      if (index === -1 || index === targetIndex) return;

      canvas.moveObjectTo(layer.object, targetIndex);
      canvas.requestRenderAll();
      updateSelectionState();
      commitHistory();
    },
    [commitHistory, updateSelectionState],
  );

  const markClean = useCallback(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    cleanSnapshotRef.current = serializeCanvas(canvas);
    callbacksRef.current.onDirtyChange?.(false);
  }, []);

  const getCanvasJson = useCallback(() => {
    const canvas = fabricRef.current;
    if (!canvas || loadErrorRef.current) return null;
    return canvas.toObject(['cmLabel']);
  }, []);

  const changeZoom = useCallback((nextZoom) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const clamped = clamp(nextZoom, ZOOM_MIN, ZOOM_MAX);
    zoomRef.current = clamped;
    setZoomLevel(clamped);
    applyViewportRef.current();
  }, []);

  const zoomIn = useCallback(() => {
    const levels = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3];
    changeZoom(levels.find((level) => level > zoomRef.current + 0.001) ?? ZOOM_MAX);
  }, [changeZoom]);

  const zoomOut = useCallback(() => {
    const levels = [3, 2.5, 2, 1.5, 1.25, 1, 0.75, 0.5];
    changeZoom(levels.find((level) => level < zoomRef.current - 0.001) ?? ZOOM_MIN);
  }, [changeZoom]);

  const fitCanvas = useCallback(() => {
    zoomRef.current = 1;
    panRef.current = { x: 0, y: 0 };
    setZoomLevel(1);
    applyViewportRef.current();
  }, []);

  const togglePanMode = useCallback(() => {
    setPanMode((current) => !current);
    setNotice('');
  }, []);

  useEffect(() => {
    panModeRef.current = panMode;
    const canvas = fabricRef.current;
    if (!canvas) return;
    canvas.selection = !panMode;
    canvas.skipTargetFind = panMode;
    if (panMode) {
      canvas.discardActiveObject();
      updateSelectionState();
    }
    canvas.requestRenderAll();
  }, [panMode, isReady, updateSelectionState]);

  useImperativeHandle(
    ref,
    () => ({
      addText,
      addImage,
      addShape,
      addTemplate,
      deleteSelected,
      duplicateSelected,
      deselectAll,
      clearCanvas,
      clearAll,
      undo,
      redo,
      markClean,
      getCanvasJson,
      getArtworkDataUrl,
      zoomIn,
      zoomOut,
      fitToScreen: fitCanvas,
      isHealthy: () => !loadErrorRef.current,
    }),
    [
      addText,
      addImage,
      addShape,
      addTemplate,
      deleteSelected,
      duplicateSelected,
      deselectAll,
      clearCanvas,
      clearAll,
      undo,
      redo,
      markClean,
      getCanvasJson,
      getArtworkDataUrl,
      zoomIn,
      zoomOut,
      fitCanvas,
    ],
  );

  useEffect(() => {
    const element = canvasElementRef.current;
    const stage = stageRef.current;
    if (!element || !stage) return undefined;

    let cancelled = false;
    const canvas = new Canvas(element, {
      width: CANVAS_SIZE,
      height: CANVAS_SIZE,
      preserveObjectStacking: true,
      selection: true,
      allowTouchScrolling: false,
      selectionColor: 'rgba(15, 118, 110, 0.08)',
      selectionBorderColor: '#0f766e',
      selectionLineWidth: 1,
    });

    fabricRef.current = canvas;

    const applyViewport = () => {
      const currentCanvas = fabricRef.current;
      if (!currentCanvas) return;

      const width = currentCanvas.getWidth();
      const baseScale = width / CANVAS_SIZE;
      const scale = baseScale * zoomRef.current;
      const tx = (width - CANVAS_SIZE * scale) / 2 + panRef.current.x;
      const ty = (width - CANVAS_SIZE * scale) / 2 + panRef.current.y;
      currentCanvas.setViewportTransform([scale, 0, 0, scale, tx, ty]);
      currentCanvas.requestRenderAll();
      setViewTransform((current) =>
        current.scale === scale && current.tx === tx && current.ty === ty
          ? current
          : { scale, tx, ty },
      );
    };

    applyViewportRef.current = applyViewport;

    const resizeToStage = () => {
      const currentCanvas = fabricRef.current;
      const currentStage = stageRef.current;
      if (!currentCanvas || !currentStage) return;

      const width = Math.max(1, Math.floor(currentStage.clientWidth));
      if (currentCanvas.getWidth() !== width || currentCanvas.getHeight() !== width) {
        currentCanvas.setDimensions({ width, height: width });
      }
      applyViewport();
    };

    const resizeObserver = new ResizeObserver(resizeToStage);
    resizeObserver.observe(stage);

    const handleMutation = () => {
      if (restoringRef.current || batchRef.current) return;
      commitHistory();
      updateSelectionState();
    };

    const handleTextChanged = () => {
      if (restoringRef.current) return;
      refreshDirtyState();
      updateSelectionState();
    };

    const handleSelection = () => {
      if (restoringRef.current) return;
      updateSelectionState();
    };

    let panState = null;

    const handleMouseDown = (event) => {
      if (!panModeRef.current || disabledRef.current) return;
      const nativeEvent = event.e;
      if (nativeEvent.button !== 0) return;
      panState = {
        clientX: nativeEvent.clientX,
        clientY: nativeEvent.clientY,
        startX: panRef.current.x,
        startY: panRef.current.y,
      };
      canvas.setCursor('grabbing');
    };

    const handlePointerMove = (event) => {
      if (!panState) return;
      panRef.current = {
        x: panState.startX + (event.clientX - panState.clientX),
        y: panState.startY + (event.clientY - panState.clientY),
      };
      applyViewport();
    };

    const handlePointerUp = () => {
      if (!panState) return;
      panState = null;
      canvas.setCursor(panModeRef.current ? 'grab' : 'default');
    };

    const handleKeyDown = (event) => {
      if (event.isComposing || disabledRef.current) return;

      const commandKey = event.ctrlKey || event.metaKey;
      if (commandKey && event.key.toLowerCase() === 's') {
        event.preventDefault();
        callbacksRef.current.onSaveRequest?.();
        return;
      }

      if (isEditableTarget(event.target) || restoringRef.current || loadErrorRef.current) {
        return;
      }

      if (commandKey && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) {
          redo();
        } else {
          undo();
        }
        return;
      }

      if (commandKey && event.key.toLowerCase() === 'y') {
        event.preventDefault();
        redo();
        return;
      }

      if (commandKey && event.key.toLowerCase() === 'd') {
        event.preventDefault();
        duplicateSelected();
        return;
      }

      const activeObjects = canvas.getActiveObjects();
      if (
        (event.key === 'Delete' || event.key === 'Backspace') &&
        activeObjects.length > 0
      ) {
        event.preventDefault();
        removeObjects(activeObjects);
        return;
      }

      if (event.key === 'Escape' && activeObjects.length > 0) {
        event.preventDefault();
        canvas.discardActiveObject();
        canvas.requestRenderAll();
        updateSelectionState();
        return;
      }

      if (
        activeObjects.length > 0 &&
        ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)
      ) {
        event.preventDefault();
        const step = event.shiftKey ? 10 : 2;
        const delta = {
          ArrowLeft: [-step, 0],
          ArrowRight: [step, 0],
          ArrowUp: [0, -step],
          ArrowDown: [0, step],
        }[event.key];

        activeObjects.forEach((object) => {
          object.set({
            left: (object.left || 0) + delta[0],
            top: (object.top || 0) + delta[1],
          });
          object.setCoords();
        });
        canvas.requestRenderAll();
        updateSelectionState();
        commitHistory();
      }
    };

    Promise.resolve(initialCanvasJson)
      .then(async (savedJson) => {
        if (cancelled) return;

        if (savedJson) {
          restoringRef.current = true;
          try {
            await canvas.loadFromJSON(savedJson);
            canvas.getObjects().forEach((object) => object.set(OBJECT_CONTROLS));
            canvas.requestRenderAll();
          } catch {
            if (!cancelled) {
              loadErrorRef.current = true;
              setLoadError(
                'This saved design could not be rendered. Reload the page or open it again from My Designs.',
              );
              setIsReady(true);
            }
            restoringRef.current = false;
            return;
          }
          restoringRef.current = false;
        }

        if (cancelled) return;

        resizeToStage();
        const initialSnapshot = serializeCanvas(canvas);
        historyRef.current = [initialSnapshot];
        historyIndexRef.current = 0;
        cleanSnapshotRef.current = initialSnapshot;
        setCanUndo(false);
        setCanRedo(false);
        setLayers(listLayers(canvas));
        setObjectCount(canvas.getObjects().length);
        setSelectionInfo(null);
        setSelectedLayerIds([]);

        if (!loadErrorRef.current) {
          canvas.on('object:added', handleMutation);
          canvas.on('object:removed', handleMutation);
          canvas.on('object:modified', handleMutation);
          canvas.on('text:changed', handleTextChanged);
          canvas.on('text:editing:exited', handleMutation);
          canvas.on('selection:created', handleSelection);
          canvas.on('selection:updated', handleSelection);
          canvas.on('selection:cleared', handleSelection);
          canvas.on('mouse:down', handleMouseDown);
          window.addEventListener('pointermove', handlePointerMove);
          window.addEventListener('pointerup', handlePointerUp);
          window.addEventListener('keydown', handleKeyDown);
        }

        setIsReady(true);
        callbacksRef.current.onDirtyChange?.(false);
        scheduleArtworkChange();
      })
      .catch(() => {
        if (!cancelled) {
          loadErrorRef.current = true;
          setLoadError('The canvas could not be prepared. Reload the page to try again.');
          setIsReady(true);
        }
      });

    return () => {
      cancelled = true;
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('keydown', handleKeyDown);
      canvas.off('object:added', handleMutation);
      canvas.off('object:removed', handleMutation);
      canvas.off('object:modified', handleMutation);
      canvas.off('text:changed', handleTextChanged);
      canvas.off('text:editing:exited', handleMutation);
      canvas.off('selection:created', handleSelection);
      canvas.off('selection:updated', handleSelection);
      canvas.off('selection:cleared', handleSelection);
      canvas.off('mouse:down', handleMouseDown);
      if (fabricRef.current === canvas) {
        fabricRef.current = null;
      }
      applyViewportRef.current = () => {};
      canvas.dispose();
    };
  }, [
    initialCanvasJson,
    commitHistory,
    duplicateSelected,
    listLayers,
    redo,
    refreshDirtyState,
    removeObjects,
    scheduleArtworkChange,
    undo,
    updateSelectionState,
  ]);

  const previewStatus = preview?.status || 'empty';
  const previewStyle = getColorPreviewStyle(preview?.colorHex);
  const placementLabel = placement === 'back' ? 'Back' : 'Front';
  const guideStyle =
    viewTransform.scale > 0
      ? {
          left: `${viewTransform.tx + PRINT_AREA.left * viewTransform.scale}px`,
          top: `${viewTransform.ty + PRINT_AREA.top * viewTransform.scale}px`,
          width: `${PRINT_AREA.width * viewTransform.scale}px`,
          height: `${PRINT_AREA.height * viewTransform.scale}px`,
        }
      : undefined;
  const selectedLayer =
    selectionInfo?.count === 1
      ? layers.find((layer) => selectedLayerIds.includes(layer.id))
      : null;
  const objects = fabricRef.current?.getObjects() ?? [];
  const activeIndex = selectedLayer ? objects.indexOf(selectedLayer.object) : -1;
  const canReorder = Boolean(selectedLayer) && activeIndex >= 0;
  const isTextSelected = selectionInfo?.isSingle && selectionInfo.kind === 'text';
  const isShapeSelected = selectionInfo?.isSingle && selectionInfo.kind === 'shape';
  const opacityPercent = Math.round((selectionInfo?.opacity ?? 1) * 100);

  return (
    <div className={`cm-canvas ${disabled ? 'is-disabled' : ''} ${panMode ? 'is-panning' : ''}`}>
      <div className="cm-canvas__toolbar" role="toolbar" aria-label="Canvas actions">
        <button
          type="button"
          className="cm-canvas__tool"
          onClick={undo}
          disabled={disabled || !isReady || !canUndo}
          title="Undo (Ctrl+Z)"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M9 7 4.5 11.5 9 16" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M4.5 11.5h8.2a5.3 5.3 0 0 1 0 10.6H10" strokeLinecap="round" />
          </svg>
          <span>Undo</span>
        </button>
        <button
          type="button"
          className="cm-canvas__tool"
          onClick={redo}
          disabled={disabled || !isReady || !canRedo}
          title="Redo (Ctrl+Shift+Z)"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="m15 7 4.5 4.5L15 16" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M19.5 11.5h-8.2a5.3 5.3 0 0 0 0 10.6H14" strokeLinecap="round" />
          </svg>
          <span>Redo</span>
        </button>
        <span className="cm-canvas__tool-divider" aria-hidden="true" />
        <button
          type="button"
          className="cm-canvas__tool"
          onClick={deselectAll}
          disabled={disabled || !isReady || !selectionInfo}
        >
          Deselect
        </button>
        <button
          type="button"
          className="cm-canvas__tool"
          onClick={duplicateSelected}
          disabled={disabled || !isReady || !selectionInfo}
          title="Duplicate selected (Ctrl+D)"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
            <path d="M15.5 8.5v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" strokeLinecap="round" />
          </svg>
          <span>Duplicate</span>
        </button>
        <button
          type="button"
          className="cm-canvas__tool"
          onClick={deleteSelected}
          disabled={disabled || !isReady || !selectionInfo}
          title="Delete selected (Delete)"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M4 7h16M9.5 7V4.8h5V7M6.5 7l.9 13h9.2l.9-13" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>Delete selected</span>
        </button>
        <span className="cm-canvas__tool-divider" aria-hidden="true" />
        <button
          type="button"
          className="cm-canvas__tool cm-canvas__tool--danger"
          onClick={clearCanvas}
          disabled={disabled || !isReady || objectCount === 0}
        >
          Clear canvas
        </button>
      </div>

      <div className="cm-canvas__stage-wrap">
        <div
          className="cm-canvas__stage"
          ref={stageRef}
          aria-label={`${placementLabel} design canvas. Add text, images or shapes, then select an element to move, resize or rotate it.`}
        >
          <div className="cm-canvas__preview" aria-hidden="true">
            {previewStatus === 'ready' ? (
              <>
                <ProductImage
                  src={preview?.imageUrl}
                  alt={preview?.productName || 'Product preview'}
                  className="cm-canvas__preview-image"
                  loading="eager"
                />
                {preview?.colorHex && (
                  <span className="cm-canvas__preview-tint" style={previewStyle} />
                )}
              </>
            ) : previewStatus === 'loading' ? (
              <span className="cm-skeleton cm-canvas__preview-skeleton" />
            ) : previewStatus === 'error' ? (
              <p className="cm-canvas__preview-note">
                The product preview could not be loaded. You can still edit the canvas.
              </p>
            ) : (
              <p className="cm-canvas__preview-note">
                Choose a product to see its preview behind your design.
              </p>
            )}
          </div>

          <canvas ref={canvasElementRef} aria-label="Editable design canvas" />

          {isReady && !loadError && guideStyle && (
            <div
              className={`cm-canvas__print-guide ${
                selectionInfo?.outOfBounds ? 'has-warning' : ''
              }`}
              style={guideStyle}
              aria-hidden="true"
            >
              <span className="cm-canvas__print-guide-label">
                {placementLabel} print area
              </span>
            </div>
          )}

          {!isReady && (
            <div className="cm-canvas__overlay" role="status" aria-live="polite">
              <span className="cm-canvas__spinner" aria-hidden="true" />
              <span>Preparing the canvas…</span>
            </div>
          )}

          {loadError && (
            <div className="cm-canvas__overlay cm-canvas__overlay--error" role="alert">
              <p>{loadError}</p>
              <button type="button" className="cm-btn cm-btn--outline cm-btn--sm" onClick={() => window.location.reload()}>
                Reload page
              </button>
            </div>
          )}

          {isReady && !loadError && objectCount === 0 && (
            <p className="cm-canvas__empty-hint">
              Add text, an image, a shape or a template from the panel to start.
            </p>
          )}

          {panMode && (
            <p className="cm-canvas__pan-hint" role="status">
              Pan mode is on — drag to move the view.
            </p>
          )}
        </div>
      </div>

      <div className="cm-canvas__viewbar" role="group" aria-label="Canvas zoom and view">
        <div className="cm-canvas__zoom-group">
          <button
            type="button"
            className="cm-canvas__view-button"
            onClick={zoomOut}
            disabled={disabled || !isReady || zoomLevel <= ZOOM_MIN}
            aria-label="Zoom out"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
              <path d="M5 12h14" strokeLinecap="round" />
            </svg>
          </button>
          <span className="cm-canvas__zoom-value" aria-live="polite">
            {Math.round(zoomLevel * 100)}%
          </span>
          <button
            type="button"
            className="cm-canvas__view-button"
            onClick={zoomIn}
            disabled={disabled || !isReady || zoomLevel >= ZOOM_MAX}
            aria-label="Zoom in"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
              <path d="M12 5v14M5 12h14" strokeLinecap="round" />
            </svg>
          </button>
          <button
            type="button"
            className="cm-canvas__view-button cm-canvas__view-button--text"
            onClick={fitCanvas}
            disabled={disabled || !isReady}
          >
            Fit
          </button>
        </div>

        <button
          type="button"
          className={`cm-canvas__view-button cm-canvas__view-button--text ${panMode ? 'is-active' : ''}`}
          onClick={togglePanMode}
          disabled={disabled || !isReady}
          aria-pressed={panMode}
          title="Drag the canvas to move the view"
        >
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d="M12 3v18M3 12h18M7 7l-4 5 4 5M17 7l4 5-4 5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Pan
        </button>

        <span className="cm-canvas__view-note">
          Guide shows the {placementLabel.toLowerCase()} printable area.
        </span>
      </div>

      {selectionInfo && (
        <div className="cm-canvas__inspector" aria-label="Selected element settings">
          <div className="cm-canvas__inspector-head">
            <div>
              <span className="cm-canvas__inspector-kicker">
                {selectionInfo.isSingle ? 'Selected element' : 'Multiple selection'}
              </span>
              <h3>{selectionInfo.label}</h3>
            </div>
            <div className="cm-canvas__inspector-order">
              <button
                type="button"
                className="cm-canvas__view-button"
                onClick={() => moveLayer(selectedLayer, 'down')}
                disabled={disabled || !canReorder || activeIndex <= 0}
                title="Send backward"
                aria-label="Send selected element backward"
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M12 19V5M6 11l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button
                type="button"
                className="cm-canvas__view-button"
                onClick={() => moveLayer(selectedLayer, 'up')}
                disabled={disabled || !canReorder || activeIndex < 0 || activeIndex >= objects.length - 1}
                title="Bring forward"
                aria-label="Bring selected element forward"
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M12 5v14M6 13l6-6 6 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button
                type="button"
                className="cm-canvas__view-button"
                onClick={() => moveLayerToEdge(selectedLayer, 'back')}
                disabled={disabled || !canReorder || activeIndex <= 0}
                title="Send to back"
                aria-label="Send selected element to back"
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M5 5h14M12 9v10M7 14l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button
                type="button"
                className="cm-canvas__view-button"
                onClick={() => moveLayerToEdge(selectedLayer, 'front')}
                disabled={disabled || !canReorder || activeIndex < 0 || activeIndex >= objects.length - 1}
                title="Bring to front"
                aria-label="Bring selected element to front"
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M5 19h14M12 5v10M7 10l5-5 5 5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          </div>

          {isTextSelected && (
            <>
              <div className="cm-canvas__field">
                <label className="cm-canvas__field-label" htmlFor="cm-edit-text">
                  Text
                </label>
                <textarea
                  id="cm-edit-text"
                  className="cm-canvas__text-input"
                  rows={2}
                  maxLength={200}
                  value={selectionInfo.text}
                  onChange={(event) => applySelectedProps({ text: event.target.value })}
                  disabled={disabled}
                />
              </div>

              <div className="cm-canvas__inspector-grid">
                <div className="cm-canvas__field">
                  <label className="cm-canvas__field-label" htmlFor="cm-edit-font">
                    Font
                  </label>
                  <select
                    id="cm-edit-font"
                    className="cm-canvas__select"
                    value={selectionInfo.fontFamily}
                    onChange={(event) => applySelectedProps({ fontFamily: event.target.value })}
                    disabled={disabled}
                  >
                    {FONT_OPTIONS.map((font) => (
                      <option key={font.value} value={font.value}>
                        {font.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="cm-canvas__field">
                  <label className="cm-canvas__field-label" htmlFor="cm-edit-size">
                    Size
                  </label>
                  <input
                    id="cm-edit-size"
                    type="number"
                    min="8"
                    max="200"
                    step="1"
                    className="cm-canvas__number-input"
                    value={selectionInfo.fontSize}
                    onChange={(event) =>
                      applySelectedProps({
                        fontSize: clamp(Number(event.target.value) || 12, 8, 200),
                      })
                    }
                    disabled={disabled}
                  />
                </div>

                <div className="cm-canvas__field">
                  <label className="cm-canvas__field-label" htmlFor="cm-edit-color">
                    Color
                  </label>
                  <input
                    id="cm-edit-color"
                    type="color"
                    className="cm-canvas__color-input"
                    value={selectionInfo.fill.startsWith('#') ? selectionInfo.fill : '#12211f'}
                    onChange={(event) => applySelectedProps({ fill: event.target.value })}
                    disabled={disabled}
                  />
                </div>
              </div>

              <div className="cm-canvas__text-styles" role="group" aria-label="Text style and alignment">
                <button
                  type="button"
                  className={`cm-canvas__style-button ${Number(selectionInfo.fontWeight) >= 700 ? 'is-active' : ''}`}
                  onClick={() =>
                    applySelectedProps({
                      fontWeight: Number(selectionInfo.fontWeight) >= 700 ? 400 : 700,
                    })
                  }
                  aria-pressed={Number(selectionInfo.fontWeight) >= 700}
                  aria-label="Bold"
                  disabled={disabled}
                >
                  <strong>B</strong>
                </button>
                <button
                  type="button"
                  className={`cm-canvas__style-button ${selectionInfo.fontStyle === 'italic' ? 'is-active' : ''}`}
                  onClick={() =>
                    applySelectedProps({
                      fontStyle: selectionInfo.fontStyle === 'italic' ? 'normal' : 'italic',
                    })
                  }
                  aria-pressed={selectionInfo.fontStyle === 'italic'}
                  aria-label="Italic"
                  disabled={disabled}
                >
                  <em>I</em>
                </button>
                <span className="cm-canvas__style-divider" aria-hidden="true" />
                {[
                  { id: 'left', label: 'Align left', icon: 'M4 6h16M4 12h10M4 18h14' },
                  { id: 'center', label: 'Align center', icon: 'M4 6h16M7 12h10M5 18h14' },
                  { id: 'right', label: 'Align right', icon: 'M4 6h16M10 12h10M6 18h14' },
                  { id: 'justify', label: 'Justify', icon: 'M4 6h16M4 12h16M4 18h16' },
                ].map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    className={`cm-canvas__style-button ${
                      selectionInfo.textAlign === option.id ? 'is-active' : ''
                    }`}
                    onClick={() => applySelectedProps({ textAlign: option.id })}
                    aria-pressed={selectionInfo.textAlign === option.id}
                    aria-label={option.label}
                    title={option.label}
                    disabled={disabled}
                  >
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <path d={option.icon} strokeLinecap="round" />
                    </svg>
                  </button>
                ))}
              </div>
            </>
          )}

          {isShapeSelected && (
            <div className="cm-canvas__inspector-grid">
              <div className="cm-canvas__field">
                <label className="cm-canvas__field-label" htmlFor="cm-edit-shape-color">
                  Fill color
                </label>
                <input
                  id="cm-edit-shape-color"
                  type="color"
                  className="cm-canvas__color-input"
                  value={selectionInfo.fill.startsWith('#') ? selectionInfo.fill : '#167d78'}
                  onChange={(event) => applySelectedProps({ fill: event.target.value })}
                  disabled={disabled}
                />
              </div>
            </div>
          )}

          {selectionInfo.isSingle && (
            <div className="cm-canvas__opacity-row">
              <label className="cm-canvas__field-label" htmlFor="cm-edit-opacity">
                Opacity
              </label>
              <input
                id="cm-edit-opacity"
                type="range"
                min="10"
                max="100"
                step="5"
                value={opacityPercent}
                onChange={(event) => applySelectedProps({ opacity: Number(event.target.value) / 100 })}
                disabled={disabled}
              />
              <span className="cm-canvas__opacity-value">{opacityPercent}%</span>
            </div>
          )}

          <div className="cm-canvas__inspector-actions">
            <button
              type="button"
              className="cm-canvas__action-button"
              onClick={() => centerSelection('horizontal')}
              disabled={disabled}
            >
              Center H
            </button>
            <button
              type="button"
              className="cm-canvas__action-button"
              onClick={() => centerSelection('vertical')}
              disabled={disabled}
            >
              Center V
            </button>
            <button
              type="button"
              className="cm-canvas__action-button"
              onClick={duplicateSelected}
              disabled={disabled}
            >
              Duplicate
            </button>
            <button
              type="button"
              className="cm-canvas__action-button is-danger"
              onClick={deleteSelected}
              disabled={disabled}
            >
              Delete
            </button>
          </div>

          {selectionInfo.outOfBounds && (
            <p className="cm-canvas__bounds-warning" role="status">
              Part of this element is outside the {placementLabel.toLowerCase()} printable area. Move
              it inside the dashed guide so it can be printed.
            </p>
          )}
        </div>
      )}

      {notice && (
        <p className="cm-canvas__notice" role="status">
          {notice}
          <button type="button" onClick={() => setNotice('')} aria-label="Dismiss message">
            Dismiss
          </button>
        </p>
      )}

      <p className="cm-canvas__hint">
        Drag an element to move it. Corner handles resize, the top handle rotates. Use the inspector
        for typography, color, opacity and layer order. Arrow keys nudge the selection, Shift+arrows
        move faster, and Ctrl+D duplicates.
      </p>

      <div className="cm-canvas__elements">
        <div className="cm-canvas__elements-head">
          <h3>Layers</h3>
          <span>{objectCount === 1 ? '1 element' : `${objectCount} elements`}</span>
        </div>

        {layers.length === 0 ? (
          <p className="cm-canvas__elements-empty">Your canvas is empty.</p>
        ) : (
          <ul className="cm-canvas__layer-list">
            {layers.map((layer, layerIndex) => (
              <li key={layer.id} className="cm-canvas__layer">
                <button
                  type="button"
                  className={`cm-canvas__layer-main ${
                    selectedLayerIds.includes(layer.id) ? 'is-selected' : ''
                  }`}
                  onClick={() => selectLayer(layer.object)}
                  aria-pressed={selectedLayerIds.includes(layer.id)}
                  aria-label={`Select ${layer.kind}: ${layer.label}`}
                  disabled={disabled}
                >
                  <span className={`cm-canvas__layer-badge is-${layer.kind}`} aria-hidden="true">
                    {layer.kind === 'text' ? 'T' : layer.kind === 'image' ? 'IMG' : 'SHP'}
                  </span>
                  <span className="cm-canvas__layer-label">{layer.label}</span>
                </button>
                <button
                  type="button"
                  className="cm-canvas__layer-order"
                  onClick={() => moveLayer(layer, 'up')}
                  aria-label={`Move ${layer.label} up one layer`}
                  title="Move up"
                  disabled={disabled || layerIndex === 0}
                >
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="m6 14 6-6 6 6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="cm-canvas__layer-order"
                  onClick={() => moveLayer(layer, 'down')}
                  aria-label={`Move ${layer.label} down one layer`}
                  title="Move down"
                  disabled={disabled || layerIndex === layers.length - 1}
                >
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="m6 10 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="cm-canvas__layer-delete"
                  onClick={() => deleteLayer(layer.object)}
                  aria-label={`Delete ${layer.kind}: ${layer.label}`}
                  disabled={disabled}
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M5 7h14M9.5 7V5h5v2M7 7l.8 12h8.4L17 7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
});

export default DesignCanvas;
