import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import HomePage from '../pages/Home/HomePage';
import AuthPage from '../pages/auth/AuthPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import MarketplacePage from '../pages/marketplace/MarketplacePage';
import ProductDetailsPage from '../pages/product/ProductDetailsPage';
import CommunityPage from '../pages/community/CommunityPage';
import ProductSelectionPage from '../pages/design/ProductSelectionPage';
import MyDesignsPage from '../pages/design/MyDesignsPage';
import CartPage from '../pages/cart/CartPage';
import CheckoutPage from '../pages/checkout/CheckoutPage';
import OrdersPage from '../pages/orders/OrdersPage';
import OrderDetailsPage from '../pages/orders/OrderDetailsPage';
import ProfilePage from '../pages/profile/ProfilePage';
import NotFoundPage from '../pages/NotFoundPage';
import AdminDashboardPage from '../pages/admin/AdminDashboardPage';
import AdminRoute from '../components/auth/AdminRoute';
import BrandRoute from '../components/auth/BrandRoute';
import ProtectedRoute from '../components/auth/ProtectedRoute';
import BrandRegisterPage from '../pages/brand/BrandRegisterPage';
import BrandDashboardPage from '../pages/brand/BrandDashboardPage';

function StudioEditRedirect() {
  const { designId } = useParams();
  return <Navigate to={`/design-workspace?designId=${encodeURIComponent(designId)}`} replace />;
}

function AppRoutes() {
  return (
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
  );
}

export default AppRoutes;
