import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Search, SlidersHorizontal, Package } from 'lucide-react'
import { productService } from '../../services/productService.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { formatMoney }      from '../../utils/format.js'
import DataState from '../../components/feedback/DataState.jsx'
import { Reveal, Stagger, StaggerItem } from '../../motion/Reveal.jsx'

function ProductCard({ product }) {
  return (
    <Link to={`/marketplace/${product.id}`} className="pv-product-card">
      <div className="pv-product-card__img">
        {product.imageUrl
          ? <img src={product.imageUrl} alt={product.name} loading="lazy" />
          : <Package size={48} color="var(--text-subtle)" aria-hidden="true" />
        }
      </div>
      <div className="pv-product-card__body">
        <p className="pv-product-card__cat">{product.categoryLabel ?? product.category ?? 'Product'}</p>
        <h3 className="pv-product-card__name">{product.name}</h3>
        <div className="pv-product-card__foot">
          <span className="pv-product-card__price">
            {formatMoney(product.price, product.currency) ?? 'See options'}
          </span>
          {product.customizable && (
            <span className="pv-badge pv-badge--teal">Customisable</span>
          )}
        </div>
      </div>
    </Link>
  )
}

function SkeletonGrid() {
  return (
    <div className="pv-product-grid">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="pv-product-card">
          <div className="pv-skeleton" style={{ aspectRatio: '1', borderRadius: 'var(--radius-lg)' }} />
          <div className="pv-product-card__body" style={{ gap: 'var(--space-2)' }}>
            <div className="pv-skeleton" style={{ height: 14, width: '40%' }} />
            <div className="pv-skeleton" style={{ height: 18, width: '70%' }} />
            <div className="pv-skeleton" style={{ height: 14, width: '30%', marginTop: 'var(--space-3)' }} />
          </div>
        </div>
      ))}
    </div>
  )
}

const SORTS = [
  { value: 'newest',  label: 'Newest' },
  { value: 'price',   label: 'Price: Low → High' },
  { value: 'popular', label: 'Popular' },
]

export default function MarketplacePage() {
  useDocumentTitle('Marketplace')

  const [products,    setProducts]    = useState([])
  const [categories,  setCategories]  = useState([])
  const [loading,     setLoading]     = useState(true)
  const [error,       setError]       = useState(null)
  const [search,      setSearch]      = useState('')
  const [categoryId,  setCategoryId]  = useState('')
  const [sort,        setSort]        = useState('newest')
  const [page,        setPage]        = useState(0)
  const [totalPages,  setTotalPages]  = useState(1)

  useEffect(() => {
    productService.getCategories().then(setCategories).catch(() => {})
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await productService.list({ search, categoryId: categoryId || undefined, sort, page, size: 20 })
      setProducts(res.items)
      setTotalPages(res.totalPages)
    } catch (e) {
      setError(e.userMessage ?? 'Failed to load products.')
    } finally {
      setLoading(false)
    }
  }, [search, categoryId, sort, page])

  useEffect(() => { load() }, [load])

  // Reset to page 0 whenever filters change
  useEffect(() => { setPage(0) }, [search, categoryId, sort])

  return (
    <div>
      <Reveal>
        <div className="pv-hero" style={{ padding: 'var(--space-7) 0 var(--space-5)' }}>
          <div className="pv-hero__eyebrow">🛍 Shop</div>
          <h1 className="pv-hero__title" style={{ fontSize: 'clamp(1.8rem,4vw,3rem)' }}>
            Browse the <em>marketplace</em>
          </h1>
          <p className="pv-hero__sub" style={{ fontSize: 'var(--fs-md)' }}>
            Unique, customisable products from independent brands
          </p>
        </div>
      </Reveal>

      {/* Filter bar */}
      <div className="pv-filter-bar">
        <div className="pv-field pv-search-input" style={{ gap: 0 }}>
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} aria-hidden="true" />
            <input
              type="search" className="pv-input" placeholder="Search products…"
              value={search} onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '2.4rem' }}
              aria-label="Search products"
            />
          </div>
        </div>

        <select className="pv-select" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}
          aria-label="Filter by category" style={{ width: 'auto', flexShrink: 0 }}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>

        <select className="pv-select" value={sort} onChange={(e) => setSort(e.target.value)}
          aria-label="Sort by" style={{ width: 'auto', flexShrink: 0 }}>
          {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>

        <span className="pv-muted" style={{ marginLeft: 'auto' }}>
          <SlidersHorizontal size={14} aria-hidden="true" style={{ display: 'inline', marginRight: 4 }} />
          Filters
        </span>
      </div>

      <DataState
        loading={loading}
        error={error}
        onRetry={load}
        skeleton={<SkeletonGrid />}
        isEmpty={products.length === 0}
        empty={{
          icon: Package,
          title: 'No products found',
          description: 'Try adjusting your search or filters.',
        }}
      >
        <Stagger>
          <div className="pv-product-grid">
            {products.map((p) => (
              <StaggerItem key={p.id}>
                <ProductCard product={p} />
              </StaggerItem>
            ))}
          </div>
        </Stagger>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="pv-pagination">
            <button className="pv-page-btn" disabled={page === 0} onClick={() => setPage((p) => p - 1)} aria-label="Previous page">‹</button>
            {Array.from({ length: totalPages }).map((_, i) => (
              <button key={i} className={`pv-page-btn${i === page ? ' active' : ''}`} onClick={() => setPage(i)} aria-label={`Page ${i + 1}`} aria-current={i === page}>{i + 1}</button>
            ))}
            <button className="pv-page-btn" disabled={page >= totalPages - 1} onClick={() => setPage((p) => p + 1)} aria-label="Next page">›</button>
          </div>
        )}
      </DataState>
    </div>
  )
}
