import {
  BadgeCheck,
  ChartNoAxesCombined,
  LayoutDashboard,
  LifeBuoy,
  MessageCircle,
  ShoppingBasket,
  Store,
  Users,
} from "lucide-react";
import { Fragment, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "../ui/sheet";
import { fetchConversations } from "@/store/chat/chat-slice";
import { getSocket } from "@/lib/socket";

const adminSidebarMenuItems = [
  { id: "dashboard", label: "Dashboard", path: "/admin/dashboard", icon: <LayoutDashboard /> },
  { id: "products", label: "Products", path: "/admin/products", icon: <ShoppingBasket /> },
  { id: "orders", label: "Orders", path: "/admin/orders", icon: <BadgeCheck /> },
  { id: "sellers", label: "Sellers", path: "/admin/sellers", icon: <Store /> },
  { id: "users", label: "Users", path: "/admin/users", icon: <Users /> },
  { id: "messages", label: "Messages", path: "/admin/messages", icon: <MessageCircle /> },
  { id: "support", label: "Support Inbox", path: "/admin/support", icon: <LifeBuoy /> },
];

/** Red, circular, animated unread badge. Hidden when count = 0. */
function UnreadBadge({ count }) {
  if (!count) return null;
  return (
    <span className="relative ml-auto flex h-5 min-w-[20px] items-center justify-center">
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-60" />
      <span
        className="relative inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold text-white"
        style={{ backgroundColor: "#EF4444" }}
      >
        {count > 99 ? "99+" : count}
      </span>
    </span>
  );
}

function MenuItems({ setOpen, supportUnread }) {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <nav className="mt-8 flex-col flex gap-1.5">
      {adminSidebarMenuItems.map((menuItem) => {
        const active = location.pathname === menuItem.path;
        return (
          <div
            key={menuItem.id}
            onClick={() => {
              navigate(menuItem.path);
              setOpen ? setOpen(false) : null;
            }}
            className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-base transition-colors ${
              active
                ? "bg-blue-50 font-semibold text-blue-600 dark:bg-blue-500/10"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <span className={active ? "text-blue-600" : ""}>{menuItem.icon}</span>
            <span>{menuItem.label}</span>
            {menuItem.id === "support" && <UnreadBadge count={supportUnread} />}
          </div>
        );
      })}
    </nav>
  );
}

function AdminSideBar({ open, setOpen }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { conversations } = useSelector((s) => s.chat);

  // Live support unread count for the sidebar badge.
  useEffect(() => {
    dispatch(fetchConversations());
    const socket = getSocket();
    const refetch = () => dispatch(fetchConversations());
    socket.on("conversation:updated", refetch);
    socket.on("message:new", refetch);
    return () => {
      socket.off("conversation:updated", refetch);
      socket.off("message:new", refetch);
    };
  }, [dispatch]);

  const supportUnread = (conversations || [])
    .filter((c) => c.context === "support")
    .reduce((sum, c) => sum + (c.unread || 0), 0);

  return (
    <Fragment>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-64">
          <div className="flex flex-col h-full">
             <SheetHeader className="border-b">
               <SheetTitle className="flex gap-2 mt-5 mb-5">
                 <ChartNoAxesCombined size={30} />
                 <div className="text-2xl font-extrabold">Admin Panel</div>
               </SheetTitle>
               <SheetDescription className="text-sm text-muted-foreground">
                 Manage your store inventory, orders, and users
               </SheetDescription>
             </SheetHeader>
            <MenuItems setOpen={setOpen} supportUnread={supportUnread} />
          </div>
        </SheetContent>
      </Sheet>
      <aside className="hidden w-64 flex-col border-r bg-background p-6 lg:flex">
        <div
          onClick={() => navigate("/admin/dashboard")}
          className="flex cursor-pointer items-center gap-2"
        >
          <ChartNoAxesCombined size={30} />
          <h1 className="text-2xl font-extrabold">Admin Panel</h1>
        </div>
        <MenuItems supportUnread={supportUnread} />
      </aside>
    </Fragment>
  );
}
export default AdminSideBar;
