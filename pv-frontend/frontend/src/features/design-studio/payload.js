/**
 * buildDesignPayload
 *
 * Maps studio state to CreateDesignRequest / UpdateDesignRequest DTO.
 *
 * Called by StudioWorkspace as:
 *   buildDesignPayload({ name, meta, sides, dims, thumbnail })
 *
 * Backend fields (CreateDesignRequest.java):
 *   name, description, productId, variantId,
 *   selectedColor, selectedSize, selectedFit, selectedSleeveType,
 *   frontArtworkJson, backArtworkJson, editorStateJson,
 *   frontPreviewUrl, backPreviewUrl
 */
export function buildDesignPayload({ name, meta = {}, sides = {}, dims, thumbnail }) {
  const editorState = {
    category:     meta.category     ?? null,
    fit:          meta.fit          ?? null,
    sleeveLength: meta.sleeveLength ?? null,
    color:        meta.productColor ?? null,
    dims,
  }

  return {
    name:               name ?? 'Untitled Design',
    description:        meta.description ?? '',
    productId:          meta.productId  != null ? Number(meta.productId)  : null,
    variantId:          meta.variantId  != null ? Number(meta.variantId)  : null,
    selectedColor:      meta.productColor   ?? null,
    selectedSize:       null,
    selectedFit:        meta.fit            ?? null,
    selectedSleeveType: meta.sleeveLength   ?? null,
    frontArtworkJson:   sides.front         ?? null,
    backArtworkJson:    sides.back          ?? null,
    editorStateJson:    JSON.stringify(editorState),
    frontPreviewUrl:    thumbnail           ?? null,
    backPreviewUrl:     null,
  }
}
