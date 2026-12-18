import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import AuthPage from '../pages/auth/AuthPage';
import SessionLoading from '../components/auth/SessionLoading';
import AdminRoute from '../components/auth/AdminRoute';
import BrandRoute from '../components/auth/BrandRoute';
import ProtectedRoute from '../components/auth/ProtectedRoute';

const HomePage = lazy(() => import('../pages/Home/HomePage'));
const ForgotPasswordPage = lazy(() => import('../pages/auth/ForgotPasswordPage'));
const MarketplacePage = lazy(() => import('../pages/marketplace/MarketplacePage'));
const ProductDetailsPage = lazy(() => import('../pages/product/ProductDetailsPage'));
const CommunityPage = lazy(() => import('../pages/community/CommunityPage'));
const ProductSelectionPage = lazy(() => import('../pages/design/ProductSelectionPage'));
const MyDesignsPage = lazy(() => import('../pages/design/MyDesignsPage'));
const CartPage = lazy(() => import('../pages/cart/CartPage'));
const CheckoutPage = lazy(() => import('../pages/checkout/CheckoutPage'));
const OrdersPage = lazy(() => import('../pages/orders/OrdersPage'));
const OrderDetailsPage = lazy(() => import('../pages/orders/OrderDetailsPage'));
const ProfilePage = lazy(() => import('../pages/profile/ProfilePage'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));
const AdminDashboardPage = lazy(() => import('../pages/admin/AdminDashboardPage'));
const BrandRegisterPage = lazy(() => import('../pages/brand/BrandRegisterPage'));
const BrandDashboardPage = lazy(() => import('../pages/brand/BrandDashboardPage'));

function StudioEditRedirect() {
  const { designId } = useParams();
  return <Navigate to={`/design-workspace?designId=${encodeURIComponent(designId)}`} replace />;
}

function AppRoutes() {
  return (
    <Suspense fallback={<SessionLoading label="Opening page…" />}>
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<AuthPage />} />
      <Route path="/register" element={<AuthPage initialMode="signup" />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/admin/login" element={<AuthPage initialRole="ADMIN" />} />
      <Route path="/brand/login" element={<AuthPage initialRole="BRAND" />} />
      <Route path="/brand/register" element={<BrandRegisterPage />} />
      <Route
        path="/brand"
        element={
          <BrandRoute>
            <BrandDashboardPage />
          </BrandRoute>
        }
      />
      <Route path="/marketplace" element={<MarketplacePage />} />
      <Route path="/marketplace/:productId" element={<ProductDetailsPage />} />
      <Route path="/community" element={<CommunityPage />} />
      <Route path="/community/:designId" element={<CommunityPage />} />
      <Route
        path="/design-studio"
        element={
          <ProtectedRoute>
            <ProductSelectionPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/design-workspace"
        element={
          <ProtectedRoute>
            <ProductSelectionPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/studio"
        element={
          <ProtectedRoute>
            <ProductSelectionPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/studio/create"
        element={
          <ProtectedRoute>
            <ProductSelectionPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/studio/edit/:designId"
        element={
          <ProtectedRoute>
            <StudioEditRedirect />
          </ProtectedRoute>
        }
      />
      <Route
        path="/designs"
        element={
          <ProtectedRoute>
            <MyDesignsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-designs"
        element={
          <ProtectedRoute>
            <MyDesignsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/cart"
        element={
          <ProtectedRoute>
            <CartPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/checkout"
        element={
          <ProtectedRoute>
            <CheckoutPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/orders"
        element={
          <ProtectedRoute>
            <OrdersPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/orders/:orderId"
        element={
          <ProtectedRoute>
            <OrderDetailsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      />
      <Route path="/dashboard" element={<Navigate to="/profile" replace />} />
      <Route
        path="/admin"
        element={
          <AdminRoute>
            <AdminDashboardPage />
          </AdminRoute>
        }
      />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
    </Suspense>
  );
}

export default AppRoutes;
