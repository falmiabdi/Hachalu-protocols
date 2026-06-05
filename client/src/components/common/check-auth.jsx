import { Navigate, useLocation } from "react-router-dom";

function CheckAuth({ isAuthenticated, user, children }) {
  const location = useLocation();

  console.log(location.pathname, isAuthenticated);

  // Helper function to get default dashboard path for a role
  const getDashboardRedirectPath = (role) => {
    switch (role) {
      case "superadmin":
        return "/superadmin/dashboard";
      case "admin":
        return "/admin/dashboard";
      case "seller":
        return "/seller/dashboard";
      case "delivery_agent":
        return "/delivery/dashboard";
      case "user":
      default:
        return "/shop/home";
    }
  };

  // 1. Root route "/" handling
  if (location.pathname === "/") {
    if (!isAuthenticated) {
      return <Navigate to="/shop/home" />;
    } else {
      return <Navigate to={getDashboardRedirectPath(user?.role)} />;
    }
  }

  // 2. Unauthenticated user trying to access private routes
  if (
    !isAuthenticated &&
    !(
      location.pathname.includes("/login") ||
      location.pathname.includes("/register") ||
      location.pathname.includes("/forgot-password") ||
      location.pathname.includes("/shop/home") ||
      location.pathname.includes("/shop/listing") ||
      location.pathname.includes("/shop/search")
    )
  ) {
    return <Navigate to="/auth/login" />;
  }

  // 3. Authenticated user trying to access login/register routes
  if (
    isAuthenticated &&
    (location.pathname.includes("/login") ||
      location.pathname.includes("/register"))
  ) {
    if (user?.role === "seller" && user?.requiresPasswordChange) {
      return <Navigate to="/seller/change-password" />;
    }
    return <Navigate to={getDashboardRedirectPath(user?.role)} />;
  }

  // 4. Role-based route protection
  if (isAuthenticated) {
    const role = user?.role;

// Seller-specific checks
    if (role === "seller") {
      const verificationStatus = user?.verificationStatus;
      
      // Force password change on first login
      if (user?.requiresPasswordChange) {
        if (location.pathname !== "/seller/change-password") {
          return <Navigate to="/seller/change-password" />;
        }
      }

      // Redirect to password change if requiresPasswordChange is set
      if (location.pathname === "/seller/change-password" && !user?.requiresPasswordChange) {
        return <Navigate to="/seller/dashboard" />;
      }

      // Force shop profile completion for unverified sellers (after password is set)
      if (
        !user?.requiresPasswordChange &&
        verificationStatus === "pending" &&
        location.pathname !== "/seller/shop" &&
        location.pathname !== "/seller/change-password" &&
        !location.pathname.includes("/seller/delivery-jobs") &&
        !location.pathname.includes("/seller/delivery-tracking")
      ) {
        return <Navigate to="/seller/shop" />;
      }

      // Block unverified sellers from uploading products
      if (verificationStatus !== "verified" && location.pathname.includes("/seller/products") && location.pathname !== "/seller/shop") {
        return <Navigate to="/seller/shop" />;
      }
    }

    // Route protection is matched by PORTAL PREFIX (startsWith), not a loose
    // substring — otherwise seller paths like "/seller/delivery-jobs" would
    // match the "/delivery" delivery-agent guard and wrongly redirect.

    // Superadmin route protection
    if (location.pathname.startsWith("/superadmin") && role !== "superadmin") {
      return <Navigate to="/unauth-page" />;
    }

    // Admin route protection
    if (location.pathname.startsWith("/admin") && role !== "admin" && role !== "superadmin") {
      return <Navigate to="/unauth-page" />;
    }

    // Seller route protection
    if (location.pathname.startsWith("/seller") && role !== "seller" && role !== "admin" && role !== "superadmin") {
      return <Navigate to="/unauth-page" />;
    }

    // Delivery agent route protection (delivery PORTAL only, not "/seller/delivery-*")
    if (location.pathname.startsWith("/delivery") && role !== "delivery_agent") {
      return <Navigate to="/unauth-page" />;
    }

    // Redirect administrative roles away from shopping views (consistent with legacy behavior)
    if (location.pathname.startsWith("/shop")) {
      if (role === "admin" || role === "superadmin") {
        return <Navigate to={getDashboardRedirectPath(role)} />;
      }
    }
  }

  return <>{children}</>;
}

export default CheckAuth;
