import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Brush, ShoppingCart } from 'lucide-react'
import { Badge, Button } from '../../components/ui/index.js'
import DataState from '../../components/feedback/DataState.jsx'
import ProductMockup from '../../components/products/ProductMockup.jsx'
import { productService } from '../../services/productService.js'
import { useApi } from '../../hooks/useApi.js'
import { useAuth } from '../../hooks/useAuth.js'
import { useCart } from '../../hooks/useCart.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { formatMoney } from '../../utils/format.js'
import { getCategory } from '../design-studio/categoryConfig.js'
import { emptySelection, saveSelection } from '../design-studio/studioSelection.js'

export default function ProductDetailPage() {
  const { productId } = useParams()
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const { addItem } = useCart()
  const { data: product, error, loading, reload } = useApi(() => productService.get(productId), [productId])
  const [imageIndex, setImageIndex] = useState(0)
  const [variantId, setVariantId] = useState(null)
  const [adding, setAdding] = useState(false)
  useDocumentTitle(product?.name ?? 'Product')

  useEffect(() => { setImageIndex(0); setVariantId(null) }, [productId])

  const variant = product?.variants.find((v) => String(v.id) === String(variantId)) ?? null
  const price = formatMoney(variant?.price ?? product?.price, product?.currency)
  const needsVariant = (product?.variants.length ?? 0) > 0
  const canCustomize = Boolean(product && product.customizable !== false && getCategory(product.category))
  const unavailable = product?.available === false || variant?.available === false

  const requireLogin = () => navigate('/login', { state: { from: `/marketplace/${productId}` } })

  const onAdd = async () => {
    if (!isAuthenticated) return requireLogin()
    setAdding(true)
    await addItem({ productId: product.id, variantId: variant?.id ?? null, quantity: 1 })
    setAdding(false)
  }

  const onDesign = () => {
    if (!isAuthenticated) return requireLogin()
    saveSelection({
      ...emptySelection(),
      category: product.category,
      product: { id: product.id, name: product.name, imageUrl: product.imageUrl },
      variant: variant ? { id: variant.id, label: variant.label } : null,
    })
    navigate('/studio?step=options')
  }

  return (
    <div className="pv-container" style={{ paddingBlock: 'var(--space-5)' }}>
      <p style={{ margin: 0 }}><Link to="/marketplace">← Back to marketplace</Link></p>
      <DataState loading={loading} error={error} onRetry={reload}>
        {product && (
          <div className="pv-detail">
            <div className="pv-gallery">
              <div className="pv-gallery__main">
                <AnimatePresence mode="wait" initial={false}><motion.div key={imageIndex} className="pv-gallery__slide" initial={{ opacity: 0, scale: 1.05 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.3 }}>
                {product.images[imageIndex]
                  ? <img src={product.images[imageIndex]} alt={`${product.name}, image ${imageIndex + 1}`} />
                  : <div style={{ width: '60%' }}><ProductMockup category={product.category ?? 'tshirt'} color="#e5e7eb" label={`${product.name} (no photo available)`} /></div>}
                </motion.div></AnimatePresence>
              </div>
              {product.images.length > 1 && (
                <div className="pv-gallery__thumbs">
                  {product.images.map((src, i) => (
                    <button key={src + i} type="button" className="pv-gallery__thumb" aria-label={`Show image ${i + 1}`} aria-current={i === imageIndex} onClick={() => setImageIndex(i)}>
                      <img src={src} alt="" />
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="pv-stack">
              <div>
                {product.categoryLabel && <Badge tone="teal">{String(product.categoryLabel)}</Badge>}
                <h1 style={{ fontSize: 'var(--fs-2xl)', marginTop: 'var(--space-2)' }}>{product.name}</h1>
                <p className="pv-price" style={{ fontSize: 'var(--fs-xl)', margin: 0 }}>{price ?? <span className="pv-muted">Price unavailable</span>}</p>
              </div>
              {product.description && <p style={{ margin: 0 }}>{product.description}</p>}
              {needsVariant && (
                <fieldset className="pv-fieldset" style={{ margin: 0 }}>
                  <legend>Variant</legend>
                  <div className="pv-chips" role="radiogroup" aria-label="Choose a variant">
                    {product.variants.map((v) => (
                      <button key={v.id ?? v.label} type="button" role="radio" aria-checked={String(variantId) === String(v.id)} className="pv-chip" disabled={v.available === false} onClick={() => setVariantId(v.id)}>
                        {v.label}{v.available === false ? ' (out of stock)' : ''}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}
              {product.available === false && <p className="pv-alert pv-alert--error" role="status">This product is currently unavailable.</p>}
              <div className="pv-row">
                <Button size="lg" leftIcon={<ShoppingCart size={18} aria-hidden="true" />} loading={adding} disabled={unavailable || (needsVariant && !variant)} onClick={onAdd}>
                  Add to cart
                </Button>
                {canCustomize && <Button size="lg" variant="secondary" leftIcon={<Brush size={18} aria-hidden="true" />} onClick={onDesign}>Start designing</Button>}
              </div>
              {needsVariant && !variant && <p className="pv-hint">Choose a variant to add this product to your cart.</p>}
              {!canCustomize && <p className="pv-hint">This product is not available for customisation.</p>}
            </div>
          </div>
        )}
      </DataState>
    </div>
  )
}
