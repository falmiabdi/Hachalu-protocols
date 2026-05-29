import {
  LayoutDashboard,
  Store,
  ShoppingBag,
  ReceiptText,
  Menu,
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";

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
  },
  {
    id: "orders",
    label: "Orders",
    path: "/seller/orders",
    icon: <ReceiptText className="w-5 h-5" />,
  },
];

function MenuItems({ setOpen }) {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <nav className="mt-8 flex flex-col gap-2">
      {sellerSidebarMenuItems.map((menuItem) => {
        const isActive = location.pathname === menuItem.path;
        return (
          <div
            key={menuItem.id}
            onClick={() => {
              navigate(menuItem.path);
              if (setOpen) setOpen(false);
            }}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg cursor-pointer transition-all duration-300 transform hover:scale-102 hover:translate-x-1 ${
              isActive
                ? "bg-[#ddb3a3] text-[#171e2b] font-bold shadow-md animate-scale-hover"
                : "text-gray-300 hover:bg-[#171e2b] hover:text-[#ddb3a3]"
            }`}
          >
            {menuItem.icon}
            <span className="text-sm font-medium">{menuItem.label}</span>
          </div>
        );
      })}
    </nav>
  );
}

function SellerSideBar({ open, setOpen }) {
  const navigate = useNavigate();

  return (
    <>
      {/* Mobile Sidebar */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-64 bg-[#171e2b] border-r border-[#ddb3a3]/20 p-6 dark-zone">
          <SheetHeader className="border-b border-[#ddb3a3]/10 pb-4">
            <SheetTitle className="flex items-center gap-2 text-white font-extrabold tracking-wider text-xl">
              <Store className="text-[#ddb3a3] w-6 h-6 animate-bounce" />
              <span>Seller Portal</span>
            </SheetTitle>
          </SheetHeader>
          <MenuItems setOpen={setOpen} />
        </SheetContent>
      </Sheet>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-[#171e2b] border-r border-[#ddb3a3]/20 p-6 dark-zone animate-slide-in-left">
        <div
          onClick={() => navigate("/seller/dashboard")}
          className="flex items-center gap-3 cursor-pointer border-b border-[#ddb3a3]/10 pb-5"
        >
          <Store className="text-[#ddb3a3] w-7 h-7" />
          <h1 className="text-white font-extrabold tracking-wider text-xl">
            Seller Portal
          </h1>
        </div>
        <MenuItems />
        <div className="mt-auto pt-6 border-t border-[#ddb3a3]/10 flex flex-col gap-2">
          <div className="text-xs text-gray-500 font-semibold uppercase tracking-wider px-2">
            Status
          </div>
          <div className="flex items-center gap-2 px-2 py-1 bg-[#ddb3a3]/10 rounded border border-[#ddb3a3]/20 text-[#ddb3a3] text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Verified Vendor
          </div>
        </div>
      </aside>
    </>
  );
}

export default SellerSideBar;
