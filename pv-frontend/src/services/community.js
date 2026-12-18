import api from './api';
import { resolvePreviewUrl } from '../utils/previewUrl';

function unwrap(response) {
  return response.data?.data ?? response.data;
}

function mapPage(page = {}) {
  return {
    content: page.content ?? page.items ?? [],
    number: page.page ?? page.number ?? 0,
    totalPages: page.totalPages ?? 0,
    totalElements: page.totalElements ?? 0,
  };
}

export function mapFeedItem(item) {
  return {
    id: item.designId,
    name: item.designName,
    description: item.designDescription,
    userId: item.ownerId,
    username: item.ownerDisplayName,
    productId: item.productId,
    productName: item.productName,
    thumbnailUrl: resolvePreviewUrl(item.frontPreviewUrl ?? item.backPreviewUrl),
    frontPreviewUrl: resolvePreviewUrl(item.frontPreviewUrl),
    backPreviewUrl: resolvePreviewUrl(item.backPreviewUrl),
    likeCount: item.likeCount,
    commentCount: item.commentCount,
    remixCount: item.remixCount,
    originalDesignId: item.originalDesignId,
    visibility: 'COMMUNITY',
    createdAt: item.createdAt,
    updatedAt: item.createdAt,
  };
}

function mapComment(comment) {
  return {
    ...comment,
    username: comment.userDisplayName,
  };
}

export async function fetchPublicDesigns({ signal } = {}) {
  const { data } = await api.get('/community/feed', {
    params: { page: 0, size: 50 },
    signal,
  });
  const page = unwrap({ data });
  return (page.content ?? page.items ?? []).map(mapFeedItem);
}

export async function fetchCommunityFeedPage({ sort = 'recent', page = 0, size = 24, signal } = {}) {
  const path = sort === 'popular' ? '/community/feed/popular' : '/community/feed';
  const { data } = await api.get(path, { params: { page, size }, signal });
  const result = mapPage(unwrap({ data }));
  return { ...result, content: result.content.map(mapFeedItem) };
}

export async function fetchDesignLikeCount(designId, { signal } = {}) {
  const { data } = await api.get(`/community/designs/${designId}/like`, { signal });
  return unwrap({ data });
}

export async function likeDesign(designId) {
  const { data } = await api.post(`/community/designs/${designId}/like`);
  return unwrap({ data });
}

export async function unlikeDesign(designId) {
  const { data } = await api.post(`/community/designs/${designId}/like`);
  return unwrap({ data });
}

export async function fetchDesignComments(designId, { signal } = {}) {
  const { data } = await api.get(`/community/designs/${designId}/comments`, {
    params: { page: 0, size: 50 },
    signal,
  });
  const page = unwrap({ data });
  return (page.content ?? page.items ?? []).map(mapComment);
}

export async function addDesignComment(designId, content) {
  const { data } = await api.post(`/community/designs/${designId}/comments`, { content });
  return mapComment(unwrap({ data }));
}

export async function updateDesignComment(designId, commentId, content) {
  const { data } = await api.put(
    `/community/designs/${designId}/comments/${commentId}`,
    { content },
  );
  return mapComment(unwrap({ data }));
}

export async function deleteDesignComment(designId, commentId) {
  await api.delete(`/community/designs/${designId}/comments/${commentId}`);
}

export async function remixDesign(designId, name) {
  const payload = typeof name === 'string' && name.trim() ? { name: name.trim() } : { name: 'Remix' };
  const { data } = await api.post(`/designs/${designId}/remix`, payload);
  const design = unwrap({ data });
  return {
    ...design,
    frontPreviewUrl: resolvePreviewUrl(design.frontPreviewUrl),
    backPreviewUrl: resolvePreviewUrl(design.backPreviewUrl),
    thumbnailUrl: resolvePreviewUrl(design.frontPreviewUrl ?? design.backPreviewUrl),
    visibility: design.status === 'PUBLISHED' ? 'COMMUNITY' : 'PRIVATE',
    designData: design.editorStateJson,
  };
}
