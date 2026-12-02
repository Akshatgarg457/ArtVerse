import api from './api';

function unwrap(response) {
  return response.data?.data ?? response.data;
}

function mapDesign(design) {
  return {
    ...design,
    designData: design.editorStateJson ?? '',
    thumbnailUrl: design.frontPreviewUrl ?? design.backPreviewUrl ?? null,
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

export async function publishDesign(designId) {
  const { data } = await api.post(`/designs/${designId}/publish`);
  return mapDesign(unwrap({ data }));
}

export async function makeDesignPrivate(designId) {
  throw new Error(
    `ProductVerse does not support making design ${designId} private after it has been published.`,
  );
}
