import { STUDIO_PRODUCTS } from '../data/studioCatalog';

const STYLE_WORDS = {
  'full-sleeve': /full[ -]?sleeve|long[ -]?sleeve/i,
  'half-sleeve': /signature tee|graphic print tee|half[ -]?sleeve/i,
  oversized: /oversized/i,
  'slim-fit': /slim|athletic tee/i,
  polo: /polo/i,
  'v-neck': /v[ -]?neck/i,
  pullover: /pullover|essential hoodie/i,
  'zip-up': /zip[ -]?up/i,
  'oversized-hoodie': /oversized/i,
  'sleeveless-hoodie': /sleeveless/i,
  'smart-watch': /smart/i,
  'classic-analog': /classic leather|analog/i,
  chronograph: /chronograph/i,
  'minimalist-watch': /minimalist|bauhaus/i,
  'campus-classic-school-bag': /campus classic/i,
  'ergolite-school-backpack': /ergolite/i,
  'school-messenger-bag': /messenger/i,
  'sports-duffle-school-bag': /duffle/i,
};

export function studioCategoryForDesign(design) {
  const exact = STUDIO_PRODUCTS.find(item =>
    item.id === design.categoryId || item.name.toLowerCase() === String(design.productName || '').toLowerCase() ||
    item.types.some(type => type.id === design.typeId || type.name === design.typeName || type.name === design.selectedSleeveType),
  );
  if (exact) return exact;
  const productName = String(design.productName || '').toLowerCase();
  const categoryId = /hoodie/.test(productName) ? 'hoodie'
    : /watch/.test(productName) ? 'watch'
      : /bag|backpack|duffle|messenger/.test(productName) ? 'bag'
        : /shirt|\btee\b/.test(productName) ? 't-shirt' : null;
  return STUDIO_PRODUCTS.find(item => item.id === categoryId) || null;
}

export function studioTypeForDesign(design) {
  const category = studioCategoryForDesign(design);
  return category?.types.find(type =>
    type.id === design.typeId || type.name === design.typeName || type.name === design.selectedSleeveType,
  ) || null;
}

export function productMatchesStudioType(product, typeId) {
  if (!typeId) return true;
  const matcher = STYLE_WORDS[typeId];
  return Boolean(matcher && matcher.test(product.name || ''));
}
