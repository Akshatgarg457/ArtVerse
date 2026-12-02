import { Link } from 'react-router-dom'
import { Package } from 'lucide-react'
import { formatMoney } from '../../utils/format.js'

export default function ProductCard({ product }) {
  return (
    <Link to={`/marketplace/${product.id}`} className="pv-product-card">
      <div className="pv-product-card__img">
        {product.imageUrl
          ? <img src={product.imageUrl} alt={product.name} loading="lazy" />
          : <Package size={40} color="var(--text-subtle)" aria-hidden="true" />
        }
      </div>
      <div className="pv-product-card__body">
        <p className="pv-product-card__cat">{product.categoryLabel ?? product.category ?? ''}</p>
        <h3 className="pv-product-card__name">{product.name}</h3>
        <div className="pv-product-card__foot">
          <span className="pv-product-card__price">
            {formatMoney(product.price, product.currency) ?? 'See options'}
          </span>
          {product.customizable && (
            <span className="pv-badge pv-badge--teal" style={{ fontSize: '0.65rem' }}>Custom</span>
          )}
        </div>
      </div>
    </Link>
  )
}

export function ProductGridSkeleton({ count = 8 }) {
  return (
    <div className="pv-product-grid">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="pv-product-card">
          <div className="pv-skeleton" style={{ aspectRatio: '1' }} />
          <div className="pv-product-card__body" style={{ gap: 'var(--space-2)' }}>
            <div className="pv-skeleton" style={{ height: 12, width: '45%' }} />
            <div className="pv-skeleton" style={{ height: 16, width: '70%' }} />
            <div className="pv-skeleton" style={{ height: 14, width: '30%', marginTop: 8 }} />
          </div>
        </div>
      ))}
    </div>
  )
}
