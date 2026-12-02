import { Link } from 'react-router-dom'

export default function Logo() {
  return (
    <Link to="/" className="pv-logo" aria-label="ProductVerse — go to home">
      <svg className="pv-logo__mark" width="32" height="32" viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="14" fill="#56c6b8" />
        <path d="M18 17h14a11 11 0 0 1 0 22H28v8H18z M28 24v9h4a4.5 4.5 0 0 0 0-9z" fill="#fff" fillRule="evenodd" />
        <circle cx="46" cy="46" r="6" fill="#F59E0B" />
      </svg>
      <span className="pv-logo__name">ProductVerse</span>
    </Link>
  )
}
