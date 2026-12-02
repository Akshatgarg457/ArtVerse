import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth }    from '../../hooks/useAuth.js'
import { useToast }   from '../../hooks/useToast.js'
import { Button }     from '../../components/ui/Button.jsx'
import Logo           from '../../components/navigation/Logo.jsx'
import { toApiError } from '../../utils/apiError.js'
import { Reveal } from '../../motion/Reveal.jsx'

const ROLES = [
  { value: 'CUSTOMER', label: 'Customer',  desc: 'Buy and personalise products' },
  { value: 'BRAND',    label: 'Brand',     desc: 'Sell your own products' },
]

export default function RegisterPage() {
  const { register } = useAuth()
  const toast        = useToast()
  const navigate     = useNavigate()

  const [fields, setFields] = useState({ displayName: '', email: '', password: '', confirm: '', role: 'CUSTOMER' })
  const [errors, setErrors] = useState({})
  const [submitting, setSub] = useState(false)
  const [apiError, setApi]   = useState(null)

  function onChange(e) {
    const { name, value } = e.target
    setFields((f) => ({ ...f, [name]: value }))
    setErrors((e) => ({ ...e, [name]: null }))
    setApi(null)
  }

  function validate() {
    const e = {}
    if (!fields.displayName.trim())      e.displayName = 'Name is required'
    if (!fields.email.trim())            e.email       = 'Email is required'
    if (!/\S+@\S+\.\S+/.test(fields.email)) e.email   = 'Enter a valid email'
    if (fields.password.length < 8)      e.password    = 'Password must be at least 8 characters'
    if (fields.password !== fields.confirm) e.confirm  = 'Passwords do not match'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function onSubmit(e) {
    e.preventDefault()
    if (!validate()) return
    setSub(true)
    try {
      await register({ displayName: fields.displayName, email: fields.email, password: fields.password, role: fields.role })
      toast.success('Account created! Welcome to ProductVerse.')
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setApi(toApiError(err).message)
    } finally {
      setSub(false)
    }
  }

  return (
    <div className="pv-auth-page">
      <Reveal>
        <div className="pv-auth-card" style={{ maxWidth: 480 }}>
          <div className="pv-auth-logo"><Logo /></div>
          <h1 className="pv-auth-title">Create account</h1>
          <p className="pv-auth-sub">Join ProductVerse for free</p>

          {apiError && (
            <div className="pv-alert pv-alert--error" style={{ marginBottom: 'var(--space-4)' }} role="alert">
              {apiError}
            </div>
          )}

          <form className="pv-auth-form" onSubmit={onSubmit} noValidate>
            <div className="pv-field">
              <label className="pv-label" htmlFor="displayName">Display name</label>
              <input id="displayName" name="displayName" type="text" autoComplete="name"
                className={`pv-input${errors.displayName ? ' is-invalid' : ''}`}
                value={fields.displayName} onChange={onChange} placeholder="Your name" />
              {errors.displayName && <span className="pv-field-error">{errors.displayName}</span>}
            </div>

            <div className="pv-field">
              <label className="pv-label" htmlFor="reg-email">Email</label>
              <input id="reg-email" name="email" type="email" autoComplete="email"
                className={`pv-input${errors.email ? ' is-invalid' : ''}`}
                value={fields.email} onChange={onChange} placeholder="you@example.com" />
              {errors.email && <span className="pv-field-error">{errors.email}</span>}
            </div>

            <div className="pv-field">
              <label className="pv-label" htmlFor="reg-password">Password</label>
              <input id="reg-password" name="password" type="password" autoComplete="new-password"
                className={`pv-input${errors.password ? ' is-invalid' : ''}`}
                value={fields.password} onChange={onChange} placeholder="Min 8 characters" />
              {errors.password && <span className="pv-field-error">{errors.password}</span>}
            </div>

            <div className="pv-field">
              <label className="pv-label" htmlFor="confirm">Confirm password</label>
              <input id="confirm" name="confirm" type="password" autoComplete="new-password"
                className={`pv-input${errors.confirm ? ' is-invalid' : ''}`}
                value={fields.confirm} onChange={onChange} placeholder="Repeat password" />
              {errors.confirm && <span className="pv-field-error">{errors.confirm}</span>}
            </div>

            {/* Role selection */}
            <div className="pv-field">
              <span className="pv-label">I want to…</span>
              <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-1)' }}>
                {ROLES.map((r) => (
                  <label key={r.value} style={{ flex: 1, cursor: 'pointer' }}>
                    <input type="radio" name="role" value={r.value}
                      checked={fields.role === r.value}
                      onChange={onChange}
                      className="pv-sr-only" />
                    <div className={`pv-mode-card${fields.role === r.value ? ' active' : ''}`} style={{ padding: 'var(--space-3)' }}>
                      <span className="pv-mode-card__title" style={{ fontSize: 'var(--fs-sm)' }}>{r.label}</span>
                      <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' }}>{r.desc}</span>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <Button type="submit" loading={submitting} className="pv-stretch">
              {submitting ? 'Creating account…' : 'Create account'}
            </Button>
          </form>

          <p className="pv-auth-footer">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </Reveal>
    </div>
  )
}
