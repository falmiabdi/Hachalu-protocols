import { Route, Routes } from "react-router-dom";
import { lazy, Suspense } from "react";
import AuthLayout from "./components/auth/layout";
import AuthLogin from "./pages/auth/login";
import AuthRegister from "./pages/auth/register";
import AuthForgotPassword from "./pages/auth/forgot-password";
import ShoppingLayout from "./components/shopping-view/layout";
import NotFound from "./pages/not-found";
import ShoppingHome from "./pages/shopping-view/home";
import ShoppingListing from "./pages/shopping-view/listing";
import ShoppingCheckout from "./pages/shopping-view/checkout";
import ShoppingAccount from "./pages/shopping-view/account";
import CheckAuth from "./components/common/check-auth";
import UnauthPage from "./pages/unauth-page";
import { useDispatch, useSelector } from "react-redux";
import { useEffect } from "react";
import { checkAuth } from "./store/auth-slice";
import { Skeleton } from "@/components/ui/skeleton";
import PaypalReturnPage from "./pages/shopping-view/paypal-return";
import PaymentSuccessPage from "./pages/shopping-view/payment-success";
import SearchProducts from "./pages/shopping-view/search";

// Admin portal (lazy — only loaded for admins)
const AdminLayout = lazy(() => import("./components/admin-view/layout"));
const AdminDashboard = lazy(() => import("./pages/admin-view/dashboard"));
const AdminProducts = lazy(() => import("./pages/admin-view/products"));
const AdminOrders = lazy(() => import("./pages/admin-view/orders"));
const AdminFeatures = lazy(() => import("./pages/admin-view/features"));
const AdminSellers = lazy(() => import("./pages/admin-view/sellers"));
const AdminUsers = lazy(() => import("./pages/admin-view/users"));
const AdminSupport = lazy(() => import("./pages/admin-view/support"));
const AdminMessages = lazy(() => import("./pages/admin-view/messages"));

// Seller portal (lazy)
const SellerLayout = lazy(() => import("./components/seller-view/layout"));
const SellerDashboard = lazy(() => import("./pages/seller-view/dashboard"));
const SellerProducts = lazy(() => import("./pages/seller-view/products"));
const SellerOrders = lazy(() => import("./pages/seller-view/orders"));
const SellerShop = lazy(() => import("./pages/seller-view/shop"));
const SellerPayments = lazy(() => import("./pages/seller-view/payments"));
const SellerMessages = lazy(() => import("./pages/seller-view/messages"));
const SellerChangePassword = lazy(() => import("./pages/seller-view/change-password-first-time"));
const SellerDeliveryJobs = lazy(() => import("./pages/seller-view/delivery-jobs"));
const SellerDeliveryTracking = lazy(() => import("./pages/seller-view/delivery-tracking"));


function App() {
  const { user, isAuthenticated, authChecking } = useSelector(
    (state) => state.auth
  );
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(checkAuth());
  }, [dispatch]);

  if (authChecking) return <Skeleton className="w-[800px] bg-black h-[600px]" />;

  return (
    <div className="flex flex-col overflow-hidden bg-white">
      <Suspense
        fallback={
          <div className="flex h-screen items-center justify-center">
            <Skeleton className="h-12 w-12 rounded-full bg-slate-200" />
          </div>
        }
      >
        <Routes>
        <Route
          path="/"
          element={
            <CheckAuth
              isAuthenticated={isAuthenticated}
              user={user}
            ></CheckAuth>
          }
        />
        <Route
          path="/auth"
          element={
            <CheckAuth isAuthenticated={isAuthenticated} user={user}>
              <AuthLayout />
            </CheckAuth>
          }
        >
          <Route path="login" element={<AuthLogin />} />
          <Route path="register" element={<AuthRegister />} />
          <Route path="forgot-password" element={<AuthForgotPassword />} />
        </Route>
        <Route
          path="/admin"
          element={
            <CheckAuth isAuthenticated={isAuthenticated} user={user}>
              <AdminLayout />
            </CheckAuth>
          }
        >
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="features" element={<AdminFeatures />} />
          <Route path="sellers" element={<AdminSellers />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="messages" element={<AdminMessages />} />
          <Route path="support" element={<AdminSupport />} />
        </Route>

        <Route
          path="/seller"
          element={
            <CheckAuth isAuthenticated={isAuthenticated} user={user}>
              <SellerLayout />
            </CheckAuth>
          }
        >
          <Route path="dashboard" element={<SellerDashboard />} />
          <Route path="products" element={<SellerProducts />} />
          <Route path="orders" element={<SellerOrders />} />
          <Route path="shop" element={<SellerShop />} />
          <Route path="payments" element={<SellerPayments />} />
          <Route path="messages" element={<SellerMessages />} />
          <Route path="change-password" element={<SellerChangePassword />} />
          <Route path="delivery-jobs" element={<SellerDeliveryJobs />} />
          <Route path="delivery-tracking" element={<SellerDeliveryTracking />} />
        </Route>

        <Route
          path="/shop"
          element={
            <CheckAuth isAuthenticated={isAuthenticated} user={user}>
              <ShoppingLayout />
            </CheckAuth>
          }
        >
          <Route path="home" element={<ShoppingHome />} />
          <Route path="listing" element={<ShoppingListing />} />
          <Route path="checkout" element={<ShoppingCheckout />} />
          <Route path="account" element={<ShoppingAccount />} />
          <Route path="paypal-return" element={<PaypalReturnPage />} />
          <Route path="payment-success" element={<PaymentSuccessPage />} />
          <Route path="search" element={<SearchProducts />} />
        </Route>
        <Route path="/unauth-page" element={<UnauthPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
    </div>
  );
}

export default App;
