import {
  AlignJustify,
  LogOut,
  Store,
  Package,
  ReceiptText,
  MessageCircle,
  LayoutDashboard,
  Wallet,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "../ui/button";
import { useDispatch, useSelector } from "react-redux";
import { logoutUser } from "@/store/auth-slice";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import UserAvatar from "@/components/common/user-avatar";
import VerificationBadge, {
  getVerificationTier,
} from "@/components/common/verification-badge";
import VerificationStatusPill from "@/components/common/verification-status-pill";

import { LanguageSwitcher } from "../common/language-switcher";
import ThemeToggle from "../common/theme-toggle";

function SellerHeader({ setOpen }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);

  function handleLogout() {
    dispatch(logoutUser());
  }

  // Seller photo lives on sellerInfo.profileImage; buyers use profilePhoto.
  // Fall back to the other source so legacy accounts still render their image.
  const avatarSrc = user?.sellerInfo?.profileImage || user?.profilePhoto || "";
  const tier = getVerificationTier(user);

  return (
    <header className="flex items-center justify-between px-6 py-4 bg-white border-b border-gray-100 shadow-sm animate-fade-in">
      <Button
        onClick={() => setOpen(true)}
        className="lg:hidden bg-[#0f172a] text-[#f59e0b] hover:bg-[#0f172a]/90 border-0 flex gap-2 items-center rounded-lg shadow-sm"
      >
        <AlignJustify className="w-5 h-5" />
        <span className="sr-only">Toggle Menu</span>
      </Button>

      <div className="flex flex-1 items-center gap-3 ml-4 lg:ml-0">
        <Store className="w-6 h-6 text-[#0f172a] hidden lg:block" />
        <h2 className="text-[#0f172a] font-bold text-lg hidden md:block">
          Shop Dashboard
        </h2>
      </div>

      <div className="flex items-center gap-5">
        <ThemeToggle />
        <LanguageSwitcher />

        <DropdownMenu>
          <DropdownMenuTrigger
            asChild
            aria-label={`Open profile menu for ${user?.userName || "merchant"}`}
          >
            <button
              type="button"
              className="flex items-center gap-3 border-r border-gray-150 pr-5 outline-none transition focus-visible:ring-2 focus-visible:ring-[#f59e0b]/60 rounded-lg"
            >
              <UserAvatar
                src={avatarSrc}
                name={user?.userName || "Merchant"}
                verified={tier >= 2}
                size="nav"
                className="hover:scale-105 transition-transform"
              />
              <div className="hidden sm:flex flex-col text-left">
                <span className="flex items-center gap-1 text-[#0f172a] font-bold text-sm leading-tight">
                  {user?.userName || "Merchant"}
                  <VerificationBadge tier={tier} size="sm" reserveSpace={false} />
                </span>
                <span className="text-gray-400 font-semibold text-xs leading-none">
                  Store Owner
                </span>
              </div>
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align="end"
            sideOffset={8}
            className="w-72 p-0 bg-background text-foreground"
          >
            {/* Profile header card — mirrors the buyer navbar pattern */}
            <div className="border-b border-border bg-muted/50 p-4">
              <div className="flex items-start gap-3">
                <UserAvatar
                  src={avatarSrc}
                  name={user?.userName || "Merchant"}
                  verified={tier >= 2}
                  size="lg"
                />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1 truncate text-sm font-extrabold text-foreground">
                    {user?.userName || "Merchant"}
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

            <DropdownMenuLabel className="px-3 pt-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Workspace
            </DropdownMenuLabel>
            <DropdownMenuItem onClick={() => navigate("/seller/dashboard")}>
              <LayoutDashboard className="mr-2 h-4 w-4" />
              Dashboard
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate("/seller/shop")}>
              <Store className="mr-2 h-4 w-4" />
              Shop Profile
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate("/seller/products")}>
              <Package className="mr-2 h-4 w-4" />
              Products
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate("/seller/orders")}>
              <ReceiptText className="mr-2 h-4 w-4" />
              Orders
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate("/seller/messages")}>
              <MessageCircle className="mr-2 h-4 w-4" />
              Messages
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate("/seller/payments")}>
              <Wallet className="mr-2 h-4 w-4" />
              Payments
            </DropdownMenuItem>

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

        <Button
          onClick={handleLogout}
          className="bg-transparent text-gray-500 hover:text-rose-600 hover:bg-rose-50 border border-gray-200 hover:border-rose-100 flex gap-2 items-center rounded-lg px-4 py-2 text-sm font-semibold shadow-sm transition-all duration-300"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </Button>
      </div>
    </header>
  );
}

export default SellerHeader;
