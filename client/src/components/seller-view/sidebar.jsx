import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  Store,
  ShoppingBag,
  ReceiptText,
  Menu,
  ListFilter,
  WalletCards,
  Truck,
  Navigation,
  Lock,
  MessageCircle,
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { categoryHierarchy } from "@/config";

const sellerSidebarMenuItems = [
  {
    id: "dashboard",
    label: "Dashboard",
    path: "/seller/dashboard",
    icon: <LayoutDashboard className="w-5 h-5" />,
  },
  {
    id: "shop",
    label: "Shop Profile",
    path: "/seller/shop",
    icon: <Store className="w-5 h-5" />,
  },
  {
    id: "products",
    label: "Products",
    path: "/seller/products",
    icon: <ShoppingBag className="w-5 h-5" />,
    /* Gated behind admin verification. The Products page itself is
       harmless to view, but creating/editing products is blocked by
       requireVerifiedSeller on the server. Showing a lock makes the
       requirement visible up-front. */
    requiresVerified: true,
  },
  {
    id: "orders",
    label: "Orders",
    path: "/seller/orders",
    icon: <ReceiptText className="w-5 h-5" />,
  },
  {
    id: "messages",
    label: "Messages",
    path: "/seller/messages",
    icon: <MessageCircle className="w-5 h-5" />,
  },
  {
    id: "delivery-jobs",
    label: "Delivery Jobs",
    path: "/seller/delivery-jobs",
    icon: <Truck className="w-5 h-5" />,
  },
  {
    id: "delivery-agents",
    label: "Track Agents",
    path: "/seller/delivery-tracking",
    icon: <Navigation className="w-5 h-5" />,
  },
  {
    id: "payments",
    label: "Payments",
    path: "/seller/payments",
    icon: <WalletCards className="w-5 h-5" />,
  },
  {
    id: "select-category",
    label: "Select Category",
    icon: <ListFilter className="w-5 h-5" />,
  },
];

function MenuItems({ setOpen, onSelectCategoryClick, verificationStatus }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const isVerified = verificationStatus === "verified";

  return (
    <nav className="mt-8 flex flex-col gap-2">
      {sellerSidebarMenuItems.map((menuItem) => {
        const isActive = location.pathname === menuItem.path;
        const isLocked = menuItem.requiresVerified && !isVerified;
        return (
          <div
            key={menuItem.id}
            onClick={() => {
              if (isLocked) {
                toast({
                  title: "Verification required",
                  description:
                    verificationStatus === "submitted"
                      ? "Your shop is awaiting admin review. You can upload products once it's verified."
                      : "Complete your shop profile and wait for admin verification to unlock product uploads.",
                  variant: "destructive",
                });
                navigate("/seller/shop");
                if (setOpen) setOpen(false);
                return;
              }
              if (menuItem.id === "select-category") {
                onSelectCategoryClick?.();
              } else {
                navigate(menuItem.path);
              }
              if (setOpen) setOpen(false);
            }}
            title={isLocked ? "Locked — awaiting admin verification" : menuItem.label}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg cursor-pointer transition-all duration-300 transform hover:scale-102 hover:translate-x-1 ${
              isActive && !isLocked
                ? "bg-blue-600 text-white font-bold shadow-md animate-scale-hover"
                : isLocked
                  ? "text-slate-500 opacity-70 hover:bg-white/5"
                  : "text-slate-300 hover:bg-white/5 hover:text-[#f59e0b]"
            }`}
          >
            {menuItem.icon}
            <span className="flex-1 text-sm font-medium">{menuItem.label}</span>
            {isLocked ? (
              <Lock className="h-4 w-4 text-amber-400" />
            ) : null}
          </div>
        );
      })}
    </nav>
  );
}

function SellerSideBar({ open, setOpen }) {
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const [categorySheetOpen, setCategorySheetOpen] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState(() => {
    try {
      const saved = localStorage.getItem("sellerSelectedCategories");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const handleCategoryChange = (catId, checked) => {
    let updated;
    if (checked) {
      updated = [...selectedCategories, catId];
    } else {
      updated = selectedCategories.filter((id) => id !== catId);
    }
    setSelectedCategories(updated);
    localStorage.setItem("sellerSelectedCategories", JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent("sellerCategoriesChanged", { detail: updated }));
  };

  const verificationStatus = user?.verificationStatus || "pending";
  const statusText =
    verificationStatus === "verified"
      ? "Verified Vendor"
      : verificationStatus === "submitted"
        ? "Under Review"
        : verificationStatus === "rejected"
          ? "Needs Update"
          : "Profile Pending";
  const statusColor =
    verificationStatus === "verified"
      ? "bg-emerald-500"
      : verificationStatus === "submitted"
        ? "bg-amber-500"
        : verificationStatus === "rejected"
          ? "bg-red-500"
          : "bg-blue-500";

  return (
    <>
      {/* Mobile Sidebar */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-64 bg-[#0f172a] border-r border-[#f59e0b]/20 p-6 dark-zone">
          <SheetHeader className="border-b border-[#f59e0b]/10 pb-4">
            <SheetTitle className="flex items-center gap-2 text-white font-extrabold tracking-wider text-xl">
              <Store className="text-[#f59e0b] w-6 h-6 animate-bounce" />
              <span>Seller Portal</span>
            </SheetTitle>
          </SheetHeader>
          <MenuItems
            setOpen={setOpen}
            onSelectCategoryClick={() => setCategorySheetOpen(true)}
            verificationStatus={verificationStatus}
          />
        </SheetContent>
      </Sheet>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-[#0f172a] border-r border-[#f59e0b]/20 p-6 dark-zone animate-slide-in-left">
        <div
          onClick={() => navigate("/seller/dashboard")}
          className="flex items-center gap-3 cursor-pointer border-b border-[#f59e0b]/10 pb-5"
        >
          <Store className="text-[#f59e0b] w-7 h-7" />
          <h1 className="text-white font-extrabold tracking-wider text-xl">
            Seller Portal
          </h1>
        </div>
        <MenuItems
          onSelectCategoryClick={() => setCategorySheetOpen(true)}
          verificationStatus={verificationStatus}
        />
        <div className="mt-auto pt-6 border-t border-[#f59e0b]/10 flex flex-col gap-2">
          <div className="text-xs text-gray-500 font-semibold uppercase tracking-wider px-2">
            Status
          </div>
          <div className="flex items-center gap-2 px-2 py-1 bg-[#f59e0b]/10 rounded border border-[#f59e0b]/20 text-[#f59e0b] text-xs font-semibold">
            <span className={`w-2 h-2 rounded-full ${statusColor} animate-pulse`} />
            {statusText}
          </div>
        </div>
      </aside>

      {/* Category Selection Sheet */}
      <Sheet open={categorySheetOpen} onOpenChange={setCategorySheetOpen}>
        <SheetContent side="left" className="w-80 bg-white p-6 overflow-y-auto">
          <SheetHeader className="border-b pb-4 mb-4">
            <SheetTitle className="text-lg font-bold text-slate-800">Select Categories</SheetTitle>
          </SheetHeader>
          <div className="space-y-6">
            {categoryHierarchy.map((section) => (
              <div key={section.id} className="space-y-3">
                <h3 className="font-bold text-sm text-slate-900 border-b pb-1">
                  {section.label.en}
                </h3>
                <div className="ml-2 space-y-2.5">
                  {section.subcategories.map((sub) => (
                    <div key={sub.id} className="flex items-center space-x-2.5">
                      <Checkbox
                        id={`sidebar-${sub.id}`}
                        checked={selectedCategories.includes(sub.id)}
                        onCheckedChange={(checked) => handleCategoryChange(sub.id, checked)}
                      />
                      <Label htmlFor={`sidebar-${sub.id}`} className="text-sm font-medium text-slate-700 cursor-pointer select-none">
                        {sub.label.en}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

export default SellerSideBar;
