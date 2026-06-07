import {
  HousePlug,
  Heart,
  LogOut,
  Menu,
  ShoppingCart,
  UserCog,
  Package,
  MessageCircle,
  LayoutDashboard,
  ShieldAlert,
  Clock,
} from "lucide-react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { Sheet, SheetContent, SheetTrigger } from "../ui/sheet";
import { Button } from "../ui/button";
import { useDispatch, useSelector } from "react-redux";
import { shoppingViewHeaderMenuItems } from "@/config";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { logoutUser } from "@/store/auth-slice";
import UserCartWrapper from "./cart-wrapper";
import { useEffect, useState } from "react";
import { fetchCartItems } from "@/store/shop/cart-slice";
import { fetchWishlist } from "@/store/shop/wishlist-slice";
import { Label } from "../ui/label";
import UserAvatar from "@/components/common/user-avatar";
import VerificationBadge, {
  getVerificationTier,
} from "@/components/common/verification-badge";

function MenuItems() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  function handleNavigate(getCurrentMenuItem) {
    sessionStorage.removeItem("filters");
    const currentFilter =
      getCurrentMenuItem.id !== "home" &&
      getCurrentMenuItem.id !== "products" &&
      getCurrentMenuItem.id !== "search"
        ? {
            category: [getCurrentMenuItem.id],
          }
        : null;

    sessionStorage.setItem("filters", JSON.stringify(currentFilter));

    location.pathname.includes("listing") && currentFilter !== null
      ? setSearchParams(
          new URLSearchParams(`?category=${getCurrentMenuItem.id}`)
        )
      : navigate(getCurrentMenuItem.path);
  }

  return (
    <nav className="flex flex-col mb-3 lg:mb-0 lg:items-center gap-6 lg:flex-row">
      {shoppingViewHeaderMenuItems.map((menuItem) => (
        <Label
          onClick={() => handleNavigate(menuItem)}
          className="text-sm font-medium cursor-pointer"
          key={menuItem.id}
        >
          {menuItem.label}
        </Label>
      ))}
    </nav>
  );
}

import { LanguageSwitcher } from "../common/language-switcher";
import ThemeToggle from "../common/theme-toggle";

/* Verification status pill rendered inside the dropdown header. Mirrors the
   spec's three states (Verified Seller / Pending / Verified Admin) and
   maps role + sellerInfo to the canonical tier system used elsewhere. */
function VerificationStatusPill({ user }) {
  const tier = getVerificationTier(user);
  const role = user?.role;

  if (role === "admin" || role === "superadmin") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
        <VerificationBadge tier={3} size="sm" reserveSpace={false} />
        Verified Admin
      </span>
    );
  }

  if (role === "seller") {
    if (user?.sellerInfo?.isVerified || user?.verificationStatus === "verified" || tier >= 2) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
          <VerificationBadge tier={2} size="sm" reserveSpace={false} />
          Verified Seller
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
        <Clock className="h-3 w-3" />
        Pending Verification
      </span>
    );
  }

  if (tier >= 2) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
        <VerificationBadge tier={2} size="sm" reserveSpace={false} />
        Verified Account
      </span>
    );
  }
  if (tier === 1) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-slate-600 dark:bg-slate-700 dark:text-slate-300">
        <VerificationBadge tier={1} size="sm" reserveSpace={false} />
        Email Verified
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:bg-slate-700 dark:text-slate-300">
      <ShieldAlert className="h-3 w-3" />
      Not Verified
    </span>
  );
}

function HeaderRightContent() {
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const { cartItems } = useSelector((state) => state.shopCart);
  const [openCartSheet, setOpenCartSheet] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  function handleLogout() {
    dispatch(logoutUser());
  }

  useEffect(() => {
    if (user?.id) {
      dispatch(fetchCartItems(user?.id));
      dispatch(fetchWishlist());
    }
  }, [dispatch, user]);

  if (!isAuthenticated) {
    return (
      <div className="flex lg:items-center lg:flex-row flex-col gap-4">
        <ThemeToggle />
        <LanguageSwitcher />
        <Button
          onClick={() => navigate("/auth/login")}
          className="bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-lg px-6 py-2 shadow-md transition-all duration-200"
        >
          Log In
        </Button>
        <Button
          onClick={() => navigate("/auth/register")}
          variant="outline"
          className="border-gray-600 hover:bg-gray-800 text-white bg-transparent font-semibold rounded-lg px-6 py-2 shadow-md transition-all duration-200"
        >
          Sign Up
        </Button>
      </div>
    );
  }

  // Avatar source — buyer photo on top-level profilePhoto, seller photo on
  // sellerInfo.profileImage. Fall back to initials inside UserAvatar.
  const avatarSrc = user?.profilePhoto || user?.sellerInfo?.profileImage || "";
  const tier = getVerificationTier(user);
  const isSeller = user?.role === "seller";
  const isAdmin = user?.role === "admin" || user?.role === "superadmin";

  return (
    <div className="flex lg:items-center lg:flex-row flex-col gap-4">
      <ThemeToggle />
      <LanguageSwitcher />
      <Button
        onClick={() => navigate("/shop/account")}
        variant="outline"
        size="icon"
        className="relative text-white border-gray-600 hover:bg-gray-800 bg-transparent"
        aria-label="Wishlist"
      >
        <Heart className="w-6 h-6" />
      </Button>
      <Sheet open={openCartSheet} onOpenChange={() => setOpenCartSheet(false)}>
        <Button
          onClick={() => setOpenCartSheet(true)}
          variant="outline"
          size="icon"
          className="relative text-white border-gray-600 hover:bg-gray-800 bg-transparent"
        >
          <ShoppingCart className="w-6 h-6" />
          <span className="absolute top-[-5px] right-[2px] font-bold text-sm bg-orange-500 text-white rounded-full w-5 h-5 flex items-center justify-center">
            {cartItems?.items?.length || 0}
          </span>
          <span className="sr-only">User cart</span>
        </Button>
        <UserCartWrapper
          setOpenCartSheet={setOpenCartSheet}
          cartItems={
            cartItems && cartItems.items && cartItems.items.length > 0
              ? cartItems.items
              : []
          }
        />
      </Sheet>

      <DropdownMenu>
        <DropdownMenuTrigger
          asChild
          aria-label={`Open profile menu for ${user?.userName || "user"}`}
        >
          <button
            type="button"
            className="rounded-full outline-none ring-offset-2 ring-offset-[#0f172a] transition focus-visible:ring-2 focus-visible:ring-blue-400"
          >
            <UserAvatar
              src={avatarSrc}
              name={user?.userName || "U"}
              verified={tier >= 2}
              size="nav"
            />
            <span className="sr-only">Open profile menu</span>
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          align="end"
          sideOffset={8}
          className="w-72 p-0 bg-background text-foreground"
        >
          {/* Profile header card */}
          <div className="border-b border-border bg-muted/50 p-4">
            <div className="flex items-start gap-3">
              <UserAvatar
                src={avatarSrc}
                name={user?.userName || "U"}
                verified={tier >= 2}
                size="lg"
              />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1 truncate text-sm font-extrabold text-foreground">
                  {user?.userName || "User"}
                  <VerificationBadge tier={tier} size="sm" reserveSpace={false} />
                </p>
                <p className="mt-0.5 truncate text-[11px] font-medium text-muted-foreground">
                  {user?.email || ""}
                </p>
                <div className="mt-2">
                  <VerificationStatusPill user={user} />
                </div>
              </div>
            </div>
          </div>

          {/* Account actions */}
          <DropdownMenuLabel className="px-3 pt-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Account
          </DropdownMenuLabel>
          <DropdownMenuItem onClick={() => navigate("/shop/account")}>
            <UserCog className="mr-2 h-4 w-4" />
            My Account
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => navigate("/shop/account")}>
            <Package className="mr-2 h-4 w-4" />
            Orders
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => navigate("/shop/account")}>
            <Heart className="mr-2 h-4 w-4" />
            Wishlist
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => navigate("/shop/account")}>
            <MessageCircle className="mr-2 h-4 w-4" />
            Messages
          </DropdownMenuItem>

          {(isSeller || isAdmin) && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="px-3 pt-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Workspace
              </DropdownMenuLabel>
              {isSeller && (
                <DropdownMenuItem onClick={() => navigate("/seller/dashboard")}>
                  <LayoutDashboard className="mr-2 h-4 w-4" />
                  Seller Dashboard
                </DropdownMenuItem>
              )}
              {isAdmin && (
                <DropdownMenuItem
                  onClick={() =>
                    navigate(user?.role === "superadmin" ? "/superadmin/dashboard" : "/admin/dashboard")
                  }
                >
                  <LayoutDashboard className="mr-2 h-4 w-4" />
                  Admin Dashboard
                </DropdownMenuItem>
              )}
            </>
          )}

          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={handleLogout}
            className="text-rose-600 focus:text-rose-700 dark:text-rose-400"
          >
            <LogOut className="mr-2 h-4 w-4" />
            Logout
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function ShoppingHeader() {
  const { isAuthenticated } = useSelector((state) => state.auth);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-gray-800 bg-[#0f172a] text-white">
      <div className="flex h-16 items-center justify-between px-4 md:px-6">
        <Link to="/shop/home" className="flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-graduation-cap h-6 w-6 text-orange-400"><path d="M21.42 10.922a2 2 0 0 1-.019 3.838L12 18.25l-9.4-3.49a2 2 0 0 1-.019-3.838L12 7.25l9.42 3.672z"/><path d="M12 22.25v-4"/><path d="M12 18.25l7-2.6v4.35a2 2 0 0 1-1.02 1.75l-5.98 3.45-5.98-3.45A2 2 0 0 1 5 19.99v-4.34l7 2.6z"/><path d="M22 10v6"/></svg>
          <span className="font-extrabold text-lg text-white tracking-tight">SuitGebeya</span>
        </Link>
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="lg:hidden">
              <Menu className="h-6 w-6" />
              <span className="sr-only">Toggle header menu</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-full max-w-xs">
            <MenuItems />
            <HeaderRightContent />
          </SheetContent>
        </Sheet>
        <div className="hidden lg:block">
          <MenuItems />
        </div>

        <div className="hidden lg:block">
          <HeaderRightContent />
        </div>
      </div>
    </header>
  );
}

export default ShoppingHeader;
