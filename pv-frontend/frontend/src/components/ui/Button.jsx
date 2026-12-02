import { forwardRef } from 'react'
import { Link } from 'react-router-dom'
import Spinner from './Spinner.jsx'

const VARIANTS = { primary: 'pv-btn--primary', secondary: 'pv-btn--secondary', ghost: 'pv-btn--ghost', danger: 'pv-btn--danger', accent: 'pv-btn--accent' }
const SIZES    = { sm: 'pv-btn--sm', md: '', lg: 'pv-btn--lg' }

export const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', leftIcon, rightIcon, loading = false, disabled = false, className = '', children, ...rest },
  ref
) {
  const cls = ['pv-btn', VARIANTS[variant] ?? VARIANTS.primary, SIZES[size], className].filter(Boolean).join(' ')
  return (
    <button ref={ref} className={cls} disabled={disabled || loading} {...rest}>
      {loading ? <Spinner size={16} label="Loading" /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  )
})

export function LinkButton({ to, variant = 'primary', size = 'md', leftIcon, rightIcon, className = '', children, ...rest }) {
  const cls = ['pv-btn', VARIANTS[variant] ?? VARIANTS.primary, SIZES[size], className].filter(Boolean).join(' ')
  return (
    <Link to={to} className={cls} {...rest}>
      {leftIcon}
      {children}
      {rightIcon}
    </Link>
  )
}
