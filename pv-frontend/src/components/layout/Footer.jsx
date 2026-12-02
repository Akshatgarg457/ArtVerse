import { Link } from 'react-router-dom';
import './Footer.css';

const FOOTER_COLUMNS = [
  {
    title: 'Explore',
    links: [
      { to: '/marketplace', label: 'Marketplace' },
      { to: '/community', label: 'Community' },
      { to: '/design-studio', label: 'Design Studio' },
    ],
  },
  {
    title: 'Your Account',
    links: [
      { to: '/login', label: 'Login' },
      { to: '/register', label: 'Register' },
      { to: '/profile', label: 'Profile' },
      { to: '/orders', label: 'Orders' },
    ],
  },
  {
    title: 'Shopping',
    links: [
      { to: '/cart', label: 'Cart' },
      { to: '/marketplace', label: 'T-Shirts' },
      { to: '/marketplace', label: 'Hoodies' },
      { to: '/marketplace', label: 'Watches' },
    ],
  },
];

function Footer() {
  return (
    <footer className="cm-footer">
      <div className="cm-container cm-footer__grid">
        <div className="cm-footer__brand">
          <Link to="/" className="cm-footer__logo-row">
            <span className="cm-footer__logo" aria-hidden="true">
              PV
            </span>
            <span className="cm-footer__name">ProductVerse</span>
          </Link>
          <p className="cm-footer__tagline">
            Community-driven product design &amp; customization platform with an integrated
            e-commerce marketplace.
          </p>
        </div>

        {FOOTER_COLUMNS.map((column) => (
          <nav key={column.title} className="cm-footer__column" aria-label={column.title}>
            <h3 className="cm-footer__title">{column.title}</h3>
            <ul>
              {column.links.map((link) => (
                <li key={link.label}>
                  <Link to={link.to} className="cm-footer__link">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="cm-footer__bottom">
        <div className="cm-container cm-footer__bottom-inner">
          <p>&copy; {new Date().getFullYear()} ProductVerse. All rights reserved.</p>
          <p>Design. Customize. Share. Shop.</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
