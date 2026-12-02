import api from './api';

function unwrap(response) {
  return response.data?.data ?? response.data;
}

function mapVariant(variant) {
  return {
    ...variant,
    price: variant.effectivePrice ?? variant.priceOverride ?? null,
    stock: variant.stockQuantity ?? null,
  };
}

function mapProduct(product) {
  return {
    ...product,
    basePrice: product.basePrice ?? product.price,
    imageUrl: product.thumbnailUrl ?? product.imageUrl ?? null,
    categoryName: product.categoryName ?? null,
    variants: (product.variants ?? []).map(mapVariant),
  };
}

export async function fetchMarketplaceProducts({ categoryId, search, sort, signal } = {}) {
  const params = {};
  if (categoryId) params.categoryId = categoryId;
  if (search) params.search = search;
  if (sort) {
    const [sortBy, sortDir] = {
      price_asc: ['basePrice', 'asc'],
      price_desc: ['basePrice', 'desc'],
      name_asc: ['name', 'asc'],
      name_desc: ['name', 'desc'],
    }[sort] ?? ['createdAt', 'desc'];
    params.sortBy = sortBy;
    params.sortDir = sortDir;
  }
  params.page = 0;
  params.size = 50;

  const { data } = await api.get('/products', { params, signal });
  const page = unwrap({ data });
  return (page.content ?? page.items ?? []).map(mapProduct);
}

export async function fetchActiveCategories({ signal } = {}) {
  const { data } = await api.get('/categories', { signal });
  const categories = unwrap({ data });
  return (categories ?? []).filter((category) => category.active !== false);
}

export async function fetchMarketplaceProduct(productId, { signal } = {}) {
  const { data } = await api.get(`/products/${productId}`, { signal });
  return mapProduct(unwrap({ data }));
}

export async function fetchMarketplaceVariants(productId, { signal } = {}) {
  const { data } = await api.get(`/products/${productId}/variants`, { signal });
  return (unwrap({ data }) ?? []).map(mapVariant);
}
