import { Link } from 'react-router-dom'
import Logo from './Logo.jsx'
import { Stagger, StaggerItem } from '../../motion/Reveal.jsx'

export default function Footer() {
  return (
    <footer className="pv-footer">
      <div className="pv-container">
        <Stagger className="pv-footer__grid" gap={0.1}>
          <StaggerItem>
            <Logo />
            <p className="pv-muted" style={{ marginTop: 'var(--space-3)', maxWidth: '32ch', fontSize: 'var(--fs-sm)' }}>
              Design, share and buy custom products with a community of creators.
            </p>
          </StaggerItem>
          <StaggerItem as="nav" aria-label="Shop">
            <h3>Shop</h3>
            <ul>
              <li><Link to="/marketplace">Marketplace</Link></li>
              <li><Link to="/studio">Design Studio</Link></li>
              <li><Link to="/cart">Cart</Link></li>
            </ul>
          </StaggerItem>
          <StaggerItem as="nav" aria-label="Community">
            <h3>Community</h3>
            <ul>
              <li><Link to="/community">Community feed</Link></li>
              <li><Link to="/my-designs">My designs</Link></li>
            </ul>
          </StaggerItem>
          <StaggerItem as="nav" aria-label="Account">
            <h3>Account</h3>
            <ul>
              <li><Link to="/login">Sign in</Link></li>
              <li><Link to="/register">Create account</Link></li>
              <li><Link to="/orders">Orders</Link></li>
            </ul>
          </StaggerItem>
        </Stagger>
        <div className="pv-footer__legal">© {new Date().getFullYear()} ProductVerse. All rights reserved.</div>
      </div>
    </footer>
  )
}
