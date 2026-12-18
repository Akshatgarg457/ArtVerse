import api from './api';
import { resolvePreviewUrl } from '../utils/previewUrl';

function unwrap(response) {
  return response.data?.data ?? response.data;
}

function mapDesign(design) {
  return {
    ...design,
    designData: design.editorStateJson ?? '',
    frontPreviewUrl: resolvePreviewUrl(design.frontPreviewUrl),
    backPreviewUrl: resolvePreviewUrl(design.backPreviewUrl),
    thumbnailUrl: resolvePreviewUrl(design.frontPreviewUrl ?? design.backPreviewUrl),
    visibility: design.status === 'PUBLISHED' ? 'COMMUNITY' : 'PRIVATE',
  };
}

function toBackendPayload(payload) {
  const editorState = payload.editorStateJson ?? payload.designData ?? '';
  return {
    name: payload.name,
    description: payload.description ?? '',
    productId: payload.productId ?? null,
    variantId: payload.variantId ?? null,
    selectedColor: payload.selectedColor ?? payload.variantColor ?? null,
    selectedSize: payload.selectedSize ?? null,
    selectedFit: payload.selectedFit ?? null,
    selectedSleeveType: payload.selectedSleeveType ?? null,
    frontArtworkJson: payload.frontArtworkJson ?? null,
    backArtworkJson: payload.backArtworkJson ?? null,
    editorStateJson: typeof editorState === 'string' ? editorState : JSON.stringify(editorState),
    frontPreviewUrl: payload.frontPreviewUrl ?? payload.thumbnailUrl ?? null,
    backPreviewUrl: payload.backPreviewUrl ?? null,
  };
}

export async function fetchMyDesigns({ signal } = {}) {
  const { data } = await api.get('/designs/my', {
    params: { page: 0, size: 50 },
    signal,
  });
  const page = unwrap({ data });
  return (page.content ?? page.items ?? []).map(mapDesign);
}

export async function fetchMyDesign(designId, { signal } = {}) {
  const { data } = await api.get(`/designs/${designId}`, { signal });
  return mapDesign(unwrap({ data }));
}

export async function createDesign(payload) {
  const { data } = await api.post('/designs', toBackendPayload(payload));
  return mapDesign(unwrap({ data }));
}

export async function updateDesign(designId, payload) {
  const { data } = await api.put(`/designs/${designId}`, toBackendPayload(payload));
  return mapDesign(unwrap({ data }));
}

export async function saveDesignWithPreviewFallback(payload, designId = null) {
  const save = data => designId ? updateDesign(designId, data) : createDesign(data);
  try {
    return { design: await save(payload), previewSkipped: false };
  } catch (error) {
    const fields = error.response?.data?.errors;
    const previewTooLong = error.response?.status === 400 &&
      ['frontPreviewUrl', 'backPreviewUrl'].some(field =>
        /size must be between 0 and 500/i.test(fields?.[field] || ''));
    if (!previewTooLong) throw error;
    const { thumbnailUrl: _thumbnailUrl, ...withoutThumbnail } = payload;
    void _thumbnailUrl;
    return {
      design: await save({ ...withoutThumbnail, frontPreviewUrl: null, backPreviewUrl: null }),
      previewSkipped: true,
    };
  }
}

export async function publishDesign(designId) {
  const { data } = await api.post(`/designs/${designId}/publish`);
  return mapDesign(unwrap({ data }));
}

export async function makeDesignPrivate(designId) {
  throw new Error(
    `ProductVerse does not support making design ${designId} private after it has been published.`,
  );
}
