export const DESIGN_NAME_MAX_LENGTH = 150;
export const DESIGN_DATA_MAX_LENGTH = 65535;
export const DESIGN_MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const DESIGN_MAX_IMAGE_DIMENSION = 900;
export const DESIGN_MAX_EMBEDDED_IMAGE_LENGTH = 46000;

export const DESIGN_PLACEMENTS = [
  { id: 'front', label: 'Front' },
  { id: 'back', label: 'Back' },
];

const META_KEY = 'cmMeta';
const META_VERSION = 1;

function normalizePlacement(value) {
  return value === 'back' ? 'back' : 'front';
}

const COLOR_NAMES = {
  black: '#111111',
  'off white': '#f5f2e9',
  'off-white': '#f5f2e9',
  white: '#ffffff',
  ivory: '#fffff0',
  cream: '#f5f0d8',
  beige: '#d8c8a8',
  tan: '#d2b48c',
  brown: '#7b4a2f',
  chocolate: '#4b2c20',
  grey: '#808080',
  gray: '#808080',
  'light grey': '#c9c9c9',
  'light gray': '#c9c9c9',
  'dark grey': '#4a4a4a',
  'dark gray': '#4a4a4a',
  charcoal: '#36454f',
  silver: '#c0c0c0',
  red: '#c62828',
  maroon: '#7b1f2b',
  crimson: '#b0173a',
  pink: '#e67fa4',
  'hot pink': '#e0218a',
  rose: '#c96b7c',
  orange: '#e8762c',
  coral: '#ef7c68',
  peach: '#f4b183',
  yellow: '#e3b505',
  mustard: '#d4a017',
  gold: '#c9a227',
  green: '#2f7d4f',
  olive: '#6b7a3a',
  mint: '#9fd9c2',
  teal: '#0f766e',
  turquoise: '#3dbfbf',
  cyan: '#28aeb8',
  blue: '#2e5fa3',
  'light blue': '#8fb8dd',
  'sky blue': '#7ec8e3',
  'royal blue': '#2546a8',
  'navy blue': '#1d2b4f',
  navy: '#1d2b4f',
  denim: '#41668f',
  purple: '#6b3fa0',
  violet: '#8a63c9',
  lavender: '#b9a7d8',
  indigo: '#3f4a92',
  magenta: '#b02a83',
  burgundy: '#6b1f33',
};

const COLOR_ENTRIES = Object.entries(COLOR_NAMES).sort(([a], [b]) => b.length - a.length);

export function getColorHex(color) {
  if (typeof color !== 'string') return null;
  const normalized = color.trim().toLowerCase();
  if (!normalized) return null;
  if (COLOR_NAMES[normalized]) return COLOR_NAMES[normalized];

  const match = COLOR_ENTRIES.find(([name]) => normalized.includes(name));
  return match ? match[1] : null;
}

export function getDesignVariantMeta(meta) {
  if (!meta || typeof meta !== 'object') {
    return { version: META_VERSION, variantId: null, variantColor: null, placement: 'front' };
  }

  const variantId =
    typeof meta.variantId === 'number' && Number.isFinite(meta.variantId) ? meta.variantId : null;
  const variantColor = typeof meta.variantColor === 'string' ? meta.variantColor : null;
  const placement = normalizePlacement(meta.placement);

  return { version: META_VERSION, variantId, variantColor, placement };
}

export function serializeDesignData(canvasJson, variantMeta) {
  return JSON.stringify({
    ...canvasJson,
    [META_KEY]: getDesignVariantMeta(variantMeta),
  });
}

export function parseDesignData(raw) {
  if (typeof raw !== 'string' || !raw.trim()) {
    return { canvasJson: null, error: 'This design does not contain any saved canvas data.' };
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { canvasJson: null, error: 'This design contains malformed canvas data.' };
  }

  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.objects)) {
    return { canvasJson: null, error: 'This design does not contain a readable canvas.' };
  }

  const { [META_KEY]: meta, ...canvasJson } = parsed;
  return { canvasJson, meta: getDesignVariantMeta(meta), error: '' };
}

export function formatDesignDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function loadImage(source) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('This image could not be read. Try another file.'));
    image.src = source;
  });
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('This image could not be read. Try another file.'));
    reader.readAsDataURL(file);
  });
}

function encodeCanvas(canvas, type, quality) {
  return canvas.toDataURL(type, quality);
}

export async function prepareImageFile(file) {
  if (!file) {
    throw new Error('Choose an image to add.');
  }

  const acceptedTypes = ['image/png', 'image/jpeg', 'image/webp'];
  if (!acceptedTypes.includes(file.type)) {
    throw new Error('Use a PNG, JPEG or WebP image.');
  }

  if (file.size > DESIGN_MAX_IMAGE_BYTES) {
    throw new Error('The image is larger than 5 MB. Choose a smaller file.');
  }

  const fileData = await readFileAsDataUrl(file);
  const image = await loadImage(fileData);

  if (!image.naturalWidth || !image.naturalHeight) {
    throw new Error('This image has no readable dimensions.');
  }

  const maxSourceSide = Math.max(image.naturalWidth, image.naturalHeight);
  const attempts = [
    [DESIGN_MAX_IMAGE_DIMENSION, 0.82],
    [760, 0.76],
    [640, 0.7],
    [520, 0.64],
    [430, 0.6],
    [340, 0.55],
  ];

  let lastWidth = image.naturalWidth;
  let lastHeight = image.naturalHeight;

  for (const [maxDimension, quality] of attempts) {
    const scale = Math.min(1, maxDimension / maxSourceSide);
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Your browser could not process this image.');
    }
    context.drawImage(image, 0, 0, width, height);

    let dataUrl = encodeCanvas(canvas, 'image/webp', quality);
    if (!dataUrl.startsWith('data:image/')) {
      dataUrl = encodeCanvas(canvas, 'image/png');
    }

    lastWidth = width;
    lastHeight = height;
    if (dataUrl.length <= DESIGN_MAX_EMBEDDED_IMAGE_LENGTH) {
      return { dataUrl, width, height };
    }
  }

  throw new Error(
    `This image is too detailed to save even at ${lastWidth}×${lastHeight}. Choose a smaller or simpler image (about 45,000 characters after compression).`,
  );
}

export async function prepareImageUrl(url, { signal } = {}) {
  if (typeof url !== 'string' || !url.trim()) {
    throw new Error('No artwork was generated.');
  }

  let response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    throw new Error('The generated artwork could not be downloaded. Generate it again and retry.', {
      cause: error,
    });
  }

  if (!response.ok) {
    throw new Error('The generated artwork could not be downloaded. Generate it again and retry.');
  }

  const blob = await response.blob();
  const type = blob.type?.startsWith('image/') ? blob.type : 'image/jpeg';
  const file = new File([blob], 'ai-artwork', { type });
  return prepareImageFile(file);
}
