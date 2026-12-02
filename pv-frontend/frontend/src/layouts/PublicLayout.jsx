import { Outlet } from 'react-router-dom'
import Navbar from '../components/navigation/Navbar.jsx'
import Footer from '../components/navigation/Footer.jsx'

export default function PublicLayout() {
  return (
    <div className="pv-page">
      <a href="#main" className="pv-skip-link">Skip to main content</a>
      <Navbar />
      <main id="main" className="pv-main pv-main--flush" tabIndex={-1}><Outlet /></main>
      <Footer />
    </div>
  )
}
