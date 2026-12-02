import { useState } from 'react'
import { useNavigate, Link }   from 'react-router-dom'
import { ArrowLeft }           from 'lucide-react'
import { orderService }        from '../../services/orderService.js'
import { useCart }             from '../../hooks/useCart.js'
import { useToast }            from '../../hooks/useToast.js'
import { useDocumentTitle }    from '../../hooks/useDocumentTitle.js'
import { Button }              from '../../components/ui/Button.jsx'
import { formatMoney }         from '../../utils/format.js'

const INIT = { name: '', line1: '', line2: '', city: '', state: '', pincode: '', country: 'India', phone: '', notes: '' }

function Field({ label, id, required, children }) {
  return (
    <div className="pv-field">
      <label className="pv-label" htmlFor={id}>{label}{required && ' *'}</label>
      {children}
    </div>
  )
}

export default function CheckoutPage() {
  useDocumentTitle('Checkout')
  const navigate   = useNavigate()
  const { cart, clearCart } = useCart()
  const toast      = useToast()

  const [fields,     setFields]  = useState(INIT)
  const [errors,     setErrors]  = useState({})
  const [submitting, setSub]     = useState(false)

  function onChange(e) {
    const { name, value } = e.target
    setFields((f) => ({ ...f, [name]: value }))
    setErrors((e) => ({ ...e, [name]: null }))
  }

  function validate() {
    const e = {}
    if (!fields.name.trim())    e.name    = 'Required'
    if (!fields.line1.trim())   e.line1   = 'Required'
    if (!fields.city.trim())    e.city    = 'Required'
    if (!fields.state.trim())   e.state   = 'Required'
    if (!fields.pincode.trim()) e.pincode = 'Required'
    if (!fields.country.trim()) e.country = 'Required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function onSubmit(e) {
    e.preventDefault()
    if (!validate()) return
    if (cart.items.length === 0) { toast.error('Your cart is empty.'); return }
    setSub(true)
    try {
      const order = await orderService.checkout(fields)
      await clearCart()
      toast.success(`Order #${order.orderNumber} placed!`)

      // Attempt to initiate payment — this may return nothing if provider is not configured.
      try {
        const payment = await orderService.initiatePayment(order.id)
        // If the provider returns a URL, open it; otherwise show the honest message below.
        if (payment?.redirectUrl) { window.location.href = payment.redirectUrl; return }
        if (payment?.providerData?.paymentUrl) { window.location.href = payment.providerData.paymentUrl; return }
      } catch { /* payment provider not configured — fall through */ }

      toast.info('Payment gateway not configured. Your order is placed and will be confirmed manually.')
      navigate(`/orders/${order.id}`, { replace: true })
    } catch (err) {
      toast.error(err.userMessage ?? 'Checkout failed. Please try again.')
    } finally {
      setSub(false)
    }
  }

  if (cart.items.length === 0) {
    return (
      <div className="pv-state" style={{ minHeight: '60vh' }}>
        <p className="pv-state__title">Your cart is empty</p>
        <Link to="/marketplace" className="pv-btn pv-btn--primary">Shop now</Link>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      <Link to="/cart" className="pv-row" style={{ display: 'inline-flex', color: 'var(--text-muted)', textDecoration: 'none', marginBottom: 'var(--space-5)', fontSize: 'var(--fs-sm)', fontWeight: 600 }}>
        <ArrowLeft size={16} /> Back to cart
      </Link>

      <h1 style={{ fontSize: 'var(--fs-3xl)', marginBottom: 'var(--space-6)' }}>Checkout</h1>

      <form onSubmit={onSubmit} noValidate>
        <div className="pv-cart-grid">
          {/* Shipping form */}
          <div className="pv-card">
            <h2 style={{ fontSize: 'var(--fs-xl)', marginBottom: 'var(--space-5)' }}>Shipping address</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              <Field label="Full name" id="name" required>
                <input id="name" name="name" className={`pv-input${errors.name ? ' is-invalid' : ''}`}
                  value={fields.name} onChange={onChange} autoComplete="name" />
                {errors.name && <span className="pv-field-error">{errors.name}</span>}
              </Field>
              <Field label="Phone" id="phone">
                <input id="phone" name="phone" type="tel" className="pv-input"
                  value={fields.phone} onChange={onChange} autoComplete="tel" />
              </Field>
              <Field label="Address line 1" id="line1" required>
                <input id="line1" name="line1" className={`pv-input${errors.line1 ? ' is-invalid' : ''}`}
                  value={fields.line1} onChange={onChange} autoComplete="address-line1" />
                {errors.line1 && <span className="pv-field-error">{errors.line1}</span>}
              </Field>
              <Field label="Address line 2" id="line2">
                <input id="line2" name="line2" className="pv-input"
                  value={fields.line2} onChange={onChange} autoComplete="address-line2" />
              </Field>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
                <Field label="City" id="city" required>
                  <input id="city" name="city" className={`pv-input${errors.city ? ' is-invalid' : ''}`}
                    value={fields.city} onChange={onChange} autoComplete="address-level2" />
                  {errors.city && <span className="pv-field-error">{errors.city}</span>}
                </Field>
                <Field label="State" id="state" required>
                  <input id="state" name="state" className={`pv-input${errors.state ? ' is-invalid' : ''}`}
                    value={fields.state} onChange={onChange} autoComplete="address-level1" />
                  {errors.state && <span className="pv-field-error">{errors.state}</span>}
                </Field>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
                <Field label="Pincode" id="pincode" required>
                  <input id="pincode" name="pincode" className={`pv-input${errors.pincode ? ' is-invalid' : ''}`}
                    value={fields.pincode} onChange={onChange} autoComplete="postal-code" />
                  {errors.pincode && <span className="pv-field-error">{errors.pincode}</span>}
                </Field>
                <Field label="Country" id="country" required>
                  <input id="country" name="country" className="pv-input"
                    value={fields.country} onChange={onChange} autoComplete="country-name" />
                </Field>
              </div>
              <Field label="Order notes (optional)" id="notes">
                <textarea id="notes" name="notes" className="pv-textarea" rows={3}
                  value={fields.notes} onChange={onChange} placeholder="Any special instructions?" />
              </Field>
            </div>
          </div>

          {/* Order summary */}
          <div className="pv-order-summary">
            <div className="pv-card">
              <h2 style={{ fontSize: 'var(--fs-xl)', marginBottom: 'var(--space-4)' }}>Order summary</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
                {cart.items.map((item) => (
                  <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-sm)' }}>
                    <span style={{ color: 'var(--text-muted)' }}>{item.productName} ×{item.quantity}</span>
                    <span style={{ fontWeight: 600 }}>{formatMoney(item.lineTotal, cart.currency) ?? '—'}</span>
                  </div>
                ))}
              </div>
              <hr className="pv-divider" />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>
                  <span>Subtotal</span><span>{formatMoney(cart.subtotal, cart.currency) ?? '—'}</span>
                </div>
                {cart.shipping != null && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>
                    <span>Shipping</span><span>{cart.shipping === 0 ? 'Free' : formatMoney(cart.shipping, cart.currency)}</span>
                  </div>
                )}
                {cart.tax != null && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-sm)', color: 'var(--text-muted)' }}>
                    <span>Tax</span><span>{formatMoney(cart.tax, cart.currency)}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: 'var(--fs-lg)', marginTop: 'var(--space-2)' }}>
                  <span>Total</span>
                  <span style={{ color: 'var(--primary)' }}>{formatMoney(cart.total, cart.currency) ?? '—'}</span>
                </div>
              </div>

              <div className="pv-alert pv-alert--info" style={{ marginTop: 'var(--space-4)', fontSize: 'var(--fs-xs)' }}>
                Payment is processed after order confirmation. No payment credentials are currently configured.
              </div>

              <Button type="submit" loading={submitting} className="pv-stretch" style={{ marginTop: 'var(--space-4)' }}>
                {submitting ? 'Placing order…' : 'Place order'}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}
