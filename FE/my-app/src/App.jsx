import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthModalProvider } from "./contexts/authModalContext";
import { AuthProvider, useAuth } from "./contexts/authContext";
import Loading from "./components/loading";
import ScrollToTop from "./components/common/scrollToTop";
import MainLayout from "./layouts/mainLayout";
import AdminLayout from "./layouts/adminLayout";
import Home from "./pages/client/home";
import Products from "./pages/client/products";
import Contact from "./pages/client/contact";
import ProductDetail from "./pages/client/productDetail";
import Cart from "./pages/client/cart";
import Checkout from "./pages/client/checkOut";
import UserProfile from "./pages/client/userProfile";
import OrderSuccess from "./pages/client/orderSuccess";
import AdminDashboard from "./pages/admin/AdminDashboard";
import InternalLogin from "./pages/admin/internalLogin";
import ProductManagement from "./pages/admin/products/productManagement";
import InventoryManagement from "./pages/admin/products/inventoryManagement";
import AddProduct from "./pages/admin/products/addProduct";
import CategoryManagement from "./pages/admin/categories/categoryManagement";
import BrandManagement from "./pages/admin/brands/brandManagement";
import AttributeManagement from "./pages/admin/attribute/attributeManagement";
import OrderManagement from "./pages/admin/orders/orderManagement";
import BannerManagement from "./pages/admin/banners/bannerManagement";
import ReviewManagement from "./pages/admin/reviews/reviewManagement";
import { canAccessAdminPath, getAdminLanding } from "./utils/adminTaskAccess";
import NotFound from "./pages/client/404";

const ShipperPreview = import.meta.env.DEV ? lazy(() => import("./pages/admin/shipperPreview")) : null;
const Shipper = lazy(() => import("./pages/client/shipper"));
const DeliveryAccess = lazy(() => import("./pages/admin/deliveryAccess"));
const InternalRegister = lazy(() => import("./pages/admin/internalRegisterPreview"));

/**
 * RequireAdmin — guard bảo vệ route admin.
 * - loading: đang check session => hiện Loading fullscreen.
 * - Chưa đăng nhập hoặc không có vai trò quản trị => về cổng nội bộ.
 * - Ngược lại => render layout admin.
 */
function RequireAdmin({ children }) {
  const { pathname } = useLocation();
  const { user, loading } = useAuth();

  if (loading) {
    return <Loading variant="fullscreen" size="medium" text="Loading..." />;
  }

  const isStaff = user?.role === "admin" || user?.role === "staff";
  if (!isStaff) {
    return <Navigate to="/admin/login" replace />;
  }

  if (pathname.replace(/\/+$/, "").toLowerCase() !== "/admin" && !canAccessAdminPath(user, pathname)) {
    return <Navigate to={getAdminLanding(user)} replace />;
  }
  return children;
}

function RequireRole({ role, children, fallback = "/" }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading variant="fullscreen" size="medium" text="Đang kiểm tra phiên…" />;
  return user?.role === role ? children : <Navigate to={fallback} replace />;
}

function AdminLanding() {
  const { user } = useAuth();
  const landing = getAdminLanding(user);

  if (landing !== "/admin") return <Navigate to={landing} replace />;
  return (
    <section className="flex-1 bg-[#f5f5f7] px-6 py-12 text-[#1d1d1f]">
      <h1 className="text-[28px] leading-[1.14] font-semibold">Chưa có vai trò tác vụ</h1>
      <p className="mt-2">Liên hệ quản trị viên để được cấp quyền truy cập.</p>
    </section>
  );
}

function App() {
  return (
    <AuthModalProvider>
      <AuthProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            <Route path="/" element={<MainLayout />}>
              <Route index element={<Home />} />
              <Route path="products" element={<Products />} />
              <Route path="contact" element={<Contact />} />
              <Route path="product_detail" element={<ProductDetail />} />
              <Route path="cart" element={<Cart />} />
              <Route path="checkout" element={<Checkout />} />
              <Route path="user_profile" element={<UserProfile />} />
              <Route path="order-success" element={<OrderSuccess />} />
              
              {/* Trang 404 cho các route người dùng chưa thiết kế */}
              <Route path="*" element={<NotFound />} />
            </Route>

            <Route path="/admin/login" element={<InternalLogin />} />
            <Route path="/admin/register" element={(
              <Suspense fallback={<Loading text="Đang mở đăng ký…" />}>
                <InternalRegister />
              </Suspense>
            )} />
            <Route
              path="/admin"
              element={
                <RequireAdmin>
                  <AdminLayout />
                </RequireAdmin>
              }
            >
              <Route
                index
                element={<AdminLanding />}
              />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="products" element={<ProductManagement />} />
              <Route path="products/inventory" element={<InventoryManagement />} />
              <Route path="product/add-product" element={<AddProduct/>} />
              <Route path="products/categories" element={<CategoryManagement />} />
              <Route path="products/brands" element={<BrandManagement />} />
              <Route path="products/attributes" element={<AttributeManagement />} />
              <Route path="orders" element={<OrderManagement />} />
              <Route path="comments" element={(
                <RequireRole role="admin">
                  <ReviewManagement />
                </RequireRole>
              )} />
              <Route path="customers/roles" element={(
                <RequireRole role="admin">
                  <Suspense fallback={<Loading text="Đang mở quyền giao hàng…" />}>
                    <DeliveryAccess />
                  </Suspense>
                </RequireRole>
              )} />
              <Route path="banners" element={<BannerManagement />} />
              {/* Catch-all: hiển thị trang NotFound cho
                  mọi link admin chưa build body */}
              <Route path="*" element={<NotFound />} />
            </Route>

            <Route path="/shipper" element={(
              <RequireRole role="shipper" fallback="/admin/login">
                <Suspense fallback={<Loading variant="fullscreen" text="Đang mở giao hàng…" />}>
                  <Shipper />
                </Suspense>
              </RequireRole>
            )} />
            {ShipperPreview && (
              <Route
                path="/shipper-preview"
                element={(
                  <RequireAdmin>
                    <Suspense fallback={<Loading variant="fullscreen" size="medium" text="Đang mở bản xem thử…" />}>
                      <ShipperPreview />
                    </Suspense>
                  </RequireAdmin>
                )}
              />
            )}
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </AuthModalProvider>
  );
}

export default App;
