import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import AppProviders from './providers/AppProviders.jsx'
import { RequireAuth, RequireAdmin, RequireGuest, RequireNotBanned } from './guards.jsx'
import Spinner from '../components/ui/Spinner.jsx'
import IntroSplash from '../motion/IntroSplash.jsx'
import PageTransition from '../motion/PageTransition.jsx'

// Layouts
const PublicLayout = lazy(() => import('../layouts/PublicLayout.jsx'))
const AppLayout    = lazy(() => import('../layouts/AppLayout.jsx'))

// Public pages
const LandingPage      = lazy(() => import('../features/marketplace/LandingPage.jsx'))
const MarketplacePage  = lazy(() => import('../features/marketplace/MarketplacePage.jsx'))
const ProductDetailPage= lazy(() => import('../features/marketplace/ProductDetailPage.jsx'))
const CommunityPage    = lazy(() => import('../features/community/CommunityPage.jsx'))
const DesignDetailPage = lazy(() => import('../features/community/DesignDetailPage.jsx'))

// Auth (guests only)
const LoginPage    = lazy(() => import('../features/auth/LoginPage.jsx'))
const RegisterPage = lazy(() => import('../features/auth/RegisterPage.jsx'))

// Authenticated pages
const DashboardPage  = lazy(() => import('../features/dashboard/DashboardPage.jsx'))
const MyDesignsPage  = lazy(() => import('../features/dashboard/MyDesignsPage.jsx'))
const ProfilePage    = lazy(() => import('../features/profile/ProfilePage.jsx'))
const CartPage       = lazy(() => import('../features/cart/CartPage.jsx'))
const CheckoutPage   = lazy(() => import('../features/cart/CheckoutPage.jsx'))
const OrdersListPage = lazy(() => import('../features/orders/OrdersListPage.jsx'))
const OrderDetailPage= lazy(() => import('../features/orders/OrderDetailPage.jsx'))

// Design Studio
const StudioSelectPage    = lazy(() => import('../features/design-studio/StudioSelectPage.jsx'))
const StudioWorkspaceRoute= lazy(() => import('../features/design-studio/StudioWorkspaceRoute.jsx'))

// Admin
const AdminDashboardPage = lazy(() => import('../features/admin/AdminDashboardPage.jsx'))
const AdminUsersPage     = lazy(() => import('../features/admin/AdminUsersPage.jsx'))
const AdminOrdersPage    = lazy(() => import('../features/admin/AdminOrdersPage.jsx'))

// 404
const NotFoundPage = lazy(() => import('../features/NotFoundPage.jsx'))

const Fallback = () => (
  <div className="pv-state" style={{ minHeight: '60vh' }}>
    <Spinner size={32} label="Loading…" />
  </div>
)

export default function App() {
  return (
    <BrowserRouter>
      <AppProviders>
        <IntroSplash />
        <Suspense fallback={<Fallback />}>
          <Routes>
            {/* Public */}
            <Route element={<PublicLayout />}>
              <Route index element={<PageTransition><LandingPage /></PageTransition>} />
              <Route path="marketplace"    element={<PageTransition><MarketplacePage /></PageTransition>} />
              <Route path="marketplace/:id" element={<PageTransition><ProductDetailPage /></PageTransition>} />
              <Route path="community"      element={<PageTransition><CommunityPage /></PageTransition>} />
              <Route path="community/:designId" element={<PageTransition><DesignDetailPage /></PageTransition>} />
            </Route>

            {/* Auth */}
            <Route path="login"    element={<RequireGuest><PageTransition><LoginPage /></PageTransition></RequireGuest>} />
            <Route path="register" element={<RequireGuest><PageTransition><RegisterPage /></PageTransition></RequireGuest>} />

            {/* Authenticated app shell */}
            <Route element={<RequireAuth><RequireNotBanned><AppLayout /></RequireNotBanned></RequireAuth>}>
              <Route path="dashboard"  element={<PageTransition><DashboardPage /></PageTransition>} />
              <Route path="my-designs" element={<PageTransition><MyDesignsPage /></PageTransition>} />
              <Route path="profile"    element={<PageTransition><ProfilePage /></PageTransition>} />
              <Route path="cart"       element={<PageTransition><CartPage /></PageTransition>} />
              <Route path="checkout"   element={<PageTransition><CheckoutPage /></PageTransition>} />
              <Route path="orders"     element={<PageTransition><OrdersListPage /></PageTransition>} />
              <Route path="orders/:id" element={<PageTransition><OrderDetailPage /></PageTransition>} />
              <Route path="studio"          element={<PageTransition><StudioSelectPage /></PageTransition>} />
              <Route path="studio/create"   element={<StudioWorkspaceRoute />} />
              <Route path="studio/edit/:designId" element={<StudioWorkspaceRoute />} />
            </Route>

            {/* Admin */}
            <Route path="admin" element={<RequireAdmin><AppLayout /></RequireAdmin>}>
              <Route index        element={<PageTransition><AdminDashboardPage /></PageTransition>} />
              <Route path="users"  element={<PageTransition><AdminUsersPage /></PageTransition>} />
              <Route path="orders" element={<PageTransition><AdminOrdersPage /></PageTransition>} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </AppProviders>
    </BrowserRouter>
  )
}
