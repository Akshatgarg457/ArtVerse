import api from './api';

// POST /designs/ai/generate — prompt plus optional print context.
// Response: { imageUrl, available, format, hasAlpha, transparentRequested, reason, retryAfterSeconds }
export async function generateAiImage({
  prompt,
  width,
  height,
  style,
  productName,
  placement,
  composition,
  background,
  signal,
} = {}) {
  const { data } = await api.post(
    '/designs/ai/generate',
    { prompt, width, height, style, productName, placement, composition, background },
    { signal, timeout: 100000 },
  );
  return data;
}
