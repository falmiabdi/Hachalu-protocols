import { Route, Routes } from "react-router-dom";
import AuthLayout from "./components/auth/layout";
import AuthLogin from "./pages/auth/login";
import AuthRegister from "./pages/auth/register";
import AdminLayout from "./components/admin-view/layout";
import AdminDashboard from "./pages/admin-view/dashboard";
import AdminProducts from "./pages/admin-view/products";
import AdminOrders from "./pages/admin-view/orders";
import AdminFeatures from "./pages/admin-view/features";
import AdminSellers from "./pages/admin-view/sellers";
import AdminUsers from "./pages/admin-view/users";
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

// Multi-Vendor Views & Layouts
import SellerLayout from "./components/seller-view/layout";
import SellerDashboard from "./pages/seller-view/dashboard";
import SellerProducts from "./pages/seller-view/products";
import SellerOrders from "./pages/seller-view/orders";
import SellerShopProfile from "./pages/seller-view/shop";
import SellerPayments from "./pages/seller-view/payments";
import SellerDeliveryJobs from "./pages/seller-view/delivery-jobs";
import SellerDeliveryTracking from "./pages/seller-view/delivery-tracking";
import ChangePasswordFirstTime from "./pages/seller-view/change-password-first-time";

import SuperAdminLayout from "./components/superadmin-view/layout";
import SuperAdminDashboard from "./pages/superadmin-view/dashboard";
import SuperAdminShops from "./pages/superadmin-view/shops";
import SuperAdminConfig from "./pages/superadmin-view/config";
import SuperAdminAdmins from "./pages/superadmin-view/admins";

import DeliveryLayout from "./components/delivery-view/layout";
import DeliveryJobsPage from "./pages/delivery-view/jobs";
import DeliveryMyActiveOrders from "./pages/delivery-view/my-orders";
import DeliveryEarnings from "./pages/delivery-view/earnings";
import DeliveryProfile from "./pages/delivery-view/profile";

function App() {
  const { user, isAuthenticated, isLoading } = useSelector(
    (state) => state.auth
  );
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(checkAuth());
  }, [dispatch]);

  if (isLoading) return <Skeleton className="w-[800px] bg-black h-[600px]" />;

  console.log(isLoading, user);

  return (
    <div className="flex flex-col overflow-hidden bg-white">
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
        </Route>

        {/* Seller first-time password change (no sidebar layout) */}
        <Route
          path="/seller/change-password"
          element={
            <CheckAuth isAuthenticated={isAuthenticated} user={user}>
              <ChangePasswordFirstTime />
            </CheckAuth>
          }
        />

        {/* Seller Route Group */}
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
          <Route path="payments" element={<SellerPayments />} />
          <Route path="shop" element={<SellerShopProfile />} />
          <Route path="delivery-jobs" element={<SellerDeliveryJobs />} />
          <Route path="delivery-tracking" element={<SellerDeliveryTracking />} />
        </Route>

        {/* SuperAdmin Route Group */}
        <Route
          path="/superadmin"
          element={
            <CheckAuth isAuthenticated={isAuthenticated} user={user}>
              <SuperAdminLayout />
            </CheckAuth>
          }
        >
          <Route path="dashboard" element={<SuperAdminDashboard />} />
          <Route path="shops" element={<SuperAdminShops />} />
          <Route path="config" element={<SuperAdminConfig />} />
          <Route path="admins" element={<SuperAdminAdmins />} />
        </Route>

        {/* Delivery Agent Route Group */}
        <Route
          path="/delivery"
          element={
            <CheckAuth isAuthenticated={isAuthenticated} user={user}>
              <DeliveryLayout />
            </CheckAuth>
          }
        >
          <Route path="dashboard" element={<DeliveryJobsPage />} />
          <Route path="jobs" element={<DeliveryJobsPage />} />
          <Route path="my-orders" element={<DeliveryMyActiveOrders />} />
          <Route path="earnings" element={<DeliveryEarnings />} />
          <Route path="profile" element={<DeliveryProfile />} />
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
    </div>
  );
}

export default App;
