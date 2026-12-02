import { Outlet } from 'react-router-dom'
import SidebarLayout from '../components/navigation/SidebarLayout.jsx'
import Navbar        from '../components/navigation/Navbar.jsx'

export default function AppLayout() {
  return (
    <div className="pv-app-layout">
      <SidebarLayout />
      <div className="pv-app-main">
        <Navbar />
        <main className="pv-app-content" id="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
