import {
  Truck,
  Compass,
  DollarSign,
  Package,
  UserCog,
  MessageCircle,
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";

const deliverySidebarMenuItems = [
  {
    id: "dashboard",
    label: "Delivery Jobs",
    path: "/delivery/jobs",
    icon: <Package className="w-5 h-5" />,
  },
  {
    id: "my-orders",
    label: "My Active Deliveries",
    path: "/delivery/my-orders",
    icon: <Compass className="w-5 h-5" />,
  },
  {
    id: "messages",
    label: "Messages",
    path: "/delivery/messages",
    icon: <MessageCircle className="w-5 h-5" />,
  },
  {
    id: "earnings",
    label: "My Earnings",
    path: "/delivery/earnings",
    icon: <DollarSign className="w-5 h-5" />,
  },
  {
    id: "profile",
    label: "My Profile",
    path: "/delivery/profile",
    icon: <UserCog className="w-5 h-5" />,
  },
];

function MenuItems({ setOpen }) {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <nav className="mt-8 flex flex-col gap-2">
      {deliverySidebarMenuItems.map((menuItem) => {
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
                ? "bg-[#F5B301] text-[#0f172a] font-bold shadow-md animate-scale-hover"
                : "text-gray-200 hover:bg-[#1E2329] hover:text-[#F5B301]"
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

function DeliverySideBar({ open, setOpen }) {
  const navigate = useNavigate();

  return (
    <>
      {/* Mobile Sidebar */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-64 bg-[#16191E] border-r border-[#F5B301]/20 p-6 dark-zone">
          <SheetHeader className="border-b border-[#F5B301]/10 pb-4">
            <SheetTitle className="flex items-center gap-2 text-white font-extrabold tracking-wider text-xl">
              <Truck className="text-[#F5B301] w-6 h-6 animate-bounce" />
              <span>Delivery Agent</span>
            </SheetTitle>
          </SheetHeader>
          <MenuItems setOpen={setOpen} />
        </SheetContent>
      </Sheet>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-[#16191E] border-r border-[#F5B301]/20 p-6 dark-zone animate-slide-in-left">
        <div
          onClick={() => navigate("/delivery/dashboard")}
          className="flex items-center gap-3 cursor-pointer border-b border-[#F5B301]/10 pb-5"
        >
          <Truck className="text-[#F5B301] w-7 h-7" />
          <h1 className="text-white font-extrabold tracking-wider text-xl">
            Delivery Agent
          </h1>
        </div>
        <MenuItems />
        <div className="mt-auto pt-6 border-t border-[#F5B301]/10 flex flex-col gap-2">
          <div className="text-xs text-gray-500 font-semibold uppercase tracking-wider px-2">
            Status
          </div>
          <div className="flex items-center gap-2 px-2 py-1 bg-emerald-950/40 rounded border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Active & Available
          </div>
        </div>
      </aside>
    </>
  );
}

export default DeliverySideBar;
