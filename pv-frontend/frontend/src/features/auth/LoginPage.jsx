import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth }    from '../../hooks/useAuth.js'
import { useToast }   from '../../hooks/useToast.js'
import { Button }     from '../../components/ui/Button.jsx'
import Logo           from '../../components/navigation/Logo.jsx'
import { toApiError } from '../../utils/apiError.js'
import { Reveal } from '../../motion/Reveal.jsx'

export default function LoginPage() {
  const { login }        = useAuth()
  const toast            = useToast()
  const navigate         = useNavigate()
  const location         = useLocation()
  const from             = location.state?.from?.pathname ?? '/dashboard'
  const expired          = location.state?.expired

  const [fields,   setFields]   = useState({ email: '', password: '' })
  const [errors,   setErrors]   = useState({})
  const [submitting, setSub]    = useState(false)
  const [apiError, setApiError] = useState(null)

  function onChange(e) {
    const { name, value } = e.target
    setFields((f) => ({ ...f, [name]: value }))
    setErrors((e) => ({ ...e, [name]: null }))
    setApiError(null)
  }

  function validate() {
    const e = {}
    if (!fields.email.trim())    e.email    = 'Email is required'
    if (!fields.password)        e.password = 'Password is required'
    if (!/\S+@\S+\.\S+/.test(fields.email)) e.email = 'Enter a valid email'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function onSubmit(e) {
    e.preventDefault()
    if (!validate()) return
    setSub(true)
    try {
      await login(fields)
      toast.success('Welcome back!')
      navigate(from, { replace: true })
    } catch (err) {
      setApiError(toApiError(err).message)
    } finally {
      setSub(false)
    }
  }

  return (
    <div className="pv-auth-page">
      <Reveal>
        <div className="pv-auth-card">
          <div className="pv-auth-logo"><Logo /></div>
          <h1 className="pv-auth-title">Sign in</h1>
          <p className="pv-auth-sub">Welcome back to ProductVerse</p>

          {expired && (
            <div className="pv-alert pv-alert--warning" style={{ marginBottom: 'var(--space-4)' }}>
              Your session expired. Please sign in again.
            </div>
          )}

          {apiError && (
            <div className="pv-alert pv-alert--error" style={{ marginBottom: 'var(--space-4)' }} role="alert">
              {apiError}
            </div>
          )}

          <form className="pv-auth-form" onSubmit={onSubmit} noValidate>
            <div className="pv-field">
              <label className="pv-label" htmlFor="email">Email</label>
              <input
                id="email" name="email" type="email" autoComplete="email"
                className={`pv-input${errors.email ? ' is-invalid' : ''}`}
                value={fields.email} onChange={onChange} placeholder="you@example.com"
              />
              {errors.email && <span className="pv-field-error">{errors.email}</span>}
            </div>

            <div className="pv-field">
              <label className="pv-label" htmlFor="password">Password</label>
              <input
                id="password" name="password" type="password" autoComplete="current-password"
                className={`pv-input${errors.password ? ' is-invalid' : ''}`}
                value={fields.password} onChange={onChange} placeholder="••••••••"
              />
              {errors.password && <span className="pv-field-error">{errors.password}</span>}
            </div>

            <Button type="submit" loading={submitting} className="pv-stretch">
              {submitting ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>

          <p className="pv-auth-footer">
            Don't have an account?{' '}
            <Link to="/register">Create one free</Link>
          </p>
        </div>
      </Reveal>
    </div>
  )
}
