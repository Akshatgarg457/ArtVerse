import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Brush, Check, Sparkles } from 'lucide-react'
import { Button, PageHeader } from '../../components/ui/index.js'
import DataState from '../../components/feedback/DataState.jsx'
import ProductMockup from '../../components/products/ProductMockup.jsx'
import { ProductGridSkeleton } from '../../components/products/ProductCard.jsx'
import { CATEGORIES, getCategory } from './categoryConfig.js'
import { emptySelection, loadSelection, saveSelection } from './studioSelection.js'
import { productService } from '../../services/productService.js'
import { useApi } from '../../hooks/useApi.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { formatMoney } from '../../utils/format.js'
import { EASE_OUT } from '../../motion/presets.js'

const STEPS = [
  { key: 'category', label: 'Category' },
  { key: 'product', label: 'Product' },
  { key: 'options', label: 'Options' },
  { key: 'method', label: 'Creation method' },
]

function Choice({ checked, onClick, art, title, subtitle, role = 'radio' }) {
  return (
    <button type="button" role={role} aria-checked={checked} className="pv-choice" onClick={onClick}>
      <div className="pv-choice__art">{art}</div>
      <div className="pv-choice__body">
        <strong>{title}{checked && <Check size={16} aria-label="selected" style={{ marginLeft: 6, verticalAlign: 'middle' }} />}</strong>
        {subtitle && <span className="pv-hint">{subtitle}</span>}
      </div>
    </button>
  )
}

export default function StudioSelectPage() {
  useDocumentTitle('Design Studio')
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [selection, setSelection] = useState(loadSelection)
  const category = getCategory(selection.category)

  // Direct navigation / refresh: clamp the requested step to what the stored selection allows.
  const reachable = !category ? 0 : !selection.product ? 1 : 3
  const requested = Math.max(0, STEPS.findIndex((s) => s.key === params.get('step')))
  const stepIndex = Math.min(requested, reachable)
  const step = STEPS[stepIndex]

  useEffect(() => { saveSelection(selection) }, [selection])

  const go = (key) => setParams({ step: key }, { replace: false })
  const patch = (p) => setSelection((s) => ({ ...s, ...p }))

  const products = useApi(
    () => (category ? productService.list({ category: category.apiValue, size: 24 }) : Promise.resolve(null)),
    [category?.id],
  )
  const detail = useApi(
    () => (selection.product ? productService.get(selection.product.id) : Promise.resolve(null)),
    [selection.product?.id],
  )

  const chooseCategory = (id) => {
    if (id !== selection.category) setSelection({ ...emptySelection(), category: id })
    go('product')
  }
  const chooseProduct = (p) => {
    setSelection((s) => ({ ...s, product: { id: p.id, name: p.name, imageUrl: p.imageUrl }, variant: null, options: {}, method: null }))
    go('options')
  }
  const chooseMethod = (method) => {
    patch({ method })
    saveSelection({ ...selection, method })
    navigate(method === 'ai' ? '/studio/ai' : '/studio/editor')
  }

  const variants = detail.data?.variants ?? []
  const supported = detail.data?.supportedOptions
  const guidance = (category?.guidance ?? []).map((g) => {
    const allowed = supported?.[g.key]
    return Array.isArray(allowed) && allowed.length ? { ...g, options: g.options.filter((o) => allowed.includes(o)) } : g
  })

  return (
    <div>
      <PageHeader title="Design Studio" description="Choose what to design, then create it manually or with AI." />
      <ol className="pv-stepper" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li key={s.key}>
            <button type="button" aria-current={i === stepIndex ? 'step' : undefined} disabled={i > reachable} onClick={() => go(s.key)}>
              {i === stepIndex && <motion.span layoutId="pv-step-pill" className="pv-stepper__pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              <span>{i + 1}. {s.label}</span>
            </button>
          </li>
        ))}
      </ol>

      <AnimatePresence mode="wait" initial={false}>
      <motion.div key={step.key} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0, transition: { duration: 0.35, ease: EASE_OUT } }} exit={{ opacity: 0, x: -40, transition: { duration: 0.15 } }}>

      {step.key === 'category' && (
        <div className="pv-grid" role="radiogroup" aria-label="Product category">
          {CATEGORIES.map((c) => (
            <Choice key={c.id} checked={selection.category === c.id} onClick={() => chooseCategory(c.id)} title={c.label} subtitle={c.description}
              art={<ProductMockup category={c.id} color="#e5e7eb" label={c.label} />} />
          ))}
        </div>
      )}

      {step.key === 'product' && category && (
        <>
          <p className="pv-muted">Pick a {category.label.toLowerCase()} from the catalog.</p>
          <DataState loading={products.loading} error={products.error} onRetry={products.reload} skeleton={<ProductGridSkeleton count={6} />}
            isEmpty={!products.data?.items.length} empty={{ title: `No ${category.label.toLowerCase()} products yet`, description: 'Products appear here once they are added to the catalog.' }}>
            <div className="pv-grid" role="radiogroup" aria-label="Product">
              {products.data?.items.map((p) => (
                <Choice key={p.id} checked={String(selection.product?.id) === String(p.id)} onClick={() => chooseProduct(p)} title={p.name}
                  subtitle={formatMoney(p.price, p.currency) ?? 'Price unavailable'}
                  art={p.imageUrl ? <img src={p.imageUrl} alt="" loading="lazy" /> : <ProductMockup category={category.id} color="#e5e7eb" label={p.name} />} />
              ))}
            </div>
          </DataState>
          <div className="pv-row" style={{ marginTop: 'var(--space-5)' }}><Button variant="ghost" leftIcon={<ArrowLeft size={16} aria-hidden="true" />} onClick={() => go('category')}>Back</Button></div>
        </>
      )}

      {step.key === 'options' && category && selection.product && (
        <>
          <DataState loading={detail.loading} error={detail.error} onRetry={detail.reload}>
            <fieldset className="pv-fieldset">
              <legend>Purchasable variant</legend>
              {variants.length === 0 ? (
                <p className="pv-hint" style={{ margin: 0 }}>This product has no variants to choose from.</p>
              ) : (
                <div className="pv-chips" role="radiogroup" aria-label="Variant">
                  {variants.map((v) => (
                    <button key={v.id ?? v.label} type="button" role="radio" aria-checked={String(selection.variant?.id) === String(v.id)} className="pv-chip" disabled={v.available === false}
                      onClick={() => patch({ variant: { id: v.id, label: v.label } })}>
                      {v.label}{v.available === false ? ' (out of stock)' : ''}
                    </button>
                  ))}
                </div>
              )}
              <p className="pv-hint">Variants come from the catalog and are what you actually buy.</p>
            </fieldset>

            {guidance.map((g) => (
              <fieldset className="pv-fieldset" key={g.key}>
                <legend>{g.label} (design guidance)</legend>
                <div className="pv-chips" role="radiogroup" aria-label={g.label}>
                  {g.options.map((o) => (
                    <button key={o} type="button" role="radio" aria-checked={selection.options[g.key] === o} className="pv-chip"
                      onClick={() => patch({ options: { ...selection.options, [g.key]: selection.options[g.key] === o ? undefined : o } })}>
                      {o}
                    </button>
                  ))}
                </div>
              </fieldset>
            ))}
            <p className="pv-hint">Design guidance is saved with your design for reference. It does not change the purchasable variant or the 3D model shape.</p>
          </DataState>
          <div className="pv-row" style={{ marginTop: 'var(--space-5)' }}>
            <Button variant="ghost" leftIcon={<ArrowLeft size={16} aria-hidden="true" />} onClick={() => go('product')}>Back</Button>
            <Button rightIcon={<ArrowRight size={16} aria-hidden="true" />} disabled={variants.length > 0 && !selection.variant} onClick={() => go('method')}>Continue</Button>
            {variants.length > 0 && !selection.variant && <span className="pv-hint">Choose a variant to continue.</span>}
          </div>
        </>
      )}

      {step.key === 'method' && category && selection.product && (
        <>
          <p className="pv-muted">Designing: <strong>{selection.product.name}</strong>{selection.variant ? ` · ${selection.variant.label}` : ''}</p>
          <div className="pv-grid pv-grid--wide">
            <button type="button" className="pv-choice" onClick={() => chooseMethod('manual')}>
              <div className="pv-choice__body"><Brush size={28} aria-hidden="true" /><strong style={{ marginTop: 8 }}>Manual editor</strong><span className="pv-hint">Add text, images, shapes and drawings yourself. No questionnaire.</span></div>
            </button>
            <button type="button" className="pv-choice" onClick={() => chooseMethod('ai')}>
              <div className="pv-choice__body"><Sparkles size={28} aria-hidden="true" /><strong style={{ marginTop: 8 }}>AI-assisted design</strong><span className="pv-hint">Answer a few questions and let the AI service draft artwork. Requires the backend AI service.</span></div>
            </button>
          </div>
          <div className="pv-row" style={{ marginTop: 'var(--space-5)' }}><Button variant="ghost" leftIcon={<ArrowLeft size={16} aria-hidden="true" />} onClick={() => go('options')}>Back</Button></div>
        </>
      )}
      </motion.div>
      </AnimatePresence>
    </div>
  )
}
