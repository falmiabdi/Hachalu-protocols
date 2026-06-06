import { AlignJustify, LogOut, Truck, User } from "lucide-react";
import { Button } from "../ui/button";
import { useDispatch, useSelector } from "react-redux";
import { logoutUser } from "@/store/auth-slice";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

import { LanguageSwitcher } from "../common/language-switcher";
import ThemeToggle from "../common/theme-toggle";
import { deliveryTheme as T } from "@/lib/delivery-theme";

function DeliveryHeader({ setOpen }) {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  function handleLogout() {
    dispatch(logoutUser());
  }

  return (
    <header
      className="flex items-center justify-between px-6 py-4 border-b shadow-sm animate-fade-in"
      style={{ backgroundColor: T.cardDark, borderColor: T.borderDark }}
    >
      <Button
        onClick={() => setOpen(true)}
        className="lg:hidden border-0 flex gap-2 items-center rounded-lg shadow-sm"
        style={{ backgroundColor: T.surfaceDark, color: T.gold }}
      >
        <AlignJustify className="w-5 h-5" />
        <span className="sr-only">Toggle Menu</span>
      </Button>

      <div className="flex flex-1 items-center gap-3 ml-4 lg:ml-0">
        <Truck className="w-6 h-6 hidden lg:block" style={{ color: T.gold }} />
        <h2 className="font-bold text-lg hidden md:block" style={{ color: T.textPrimary }}>
          Delivery Hub
        </h2>
      </div>

      <div className="flex items-center gap-5">
        <ThemeToggle />
        <LanguageSwitcher />
        <div className="flex items-center gap-3 border-r pr-5" style={{ borderColor: T.borderDark }}>
          <Avatar
            className="h-9 w-9 border-2 hover:scale-105 transition-transform cursor-pointer"
            style={{ borderColor: T.gold }}
          >
            <AvatarFallback className="font-bold text-sm" style={{ backgroundColor: T.surfaceDark, color: T.gold }}>
              {user?.userName ? user.userName.substring(0, 2).toUpperCase() : <User className="w-4 h-4" />}
            </AvatarFallback>
          </Avatar>
          <div className="hidden sm:flex flex-col text-left">
            <span className="font-bold text-sm leading-tight" style={{ color: T.textPrimary }}>
              {user?.userName || "Courier"}
            </span>
            <span className="font-semibold text-xs leading-none" style={{ color: T.textSecondary }}>
              Delivery Agent
            </span>
          </div>
        </div>

        <Button
          onClick={handleLogout}
          className="bg-transparent text-rose-300 hover:text-rose-200 hover:bg-rose-500/10 border flex gap-2 items-center rounded-lg px-4 py-2 text-sm font-semibold shadow-sm transition-all duration-300"
          style={{ borderColor: T.borderDark }}
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </Button>
      </div>
    </header>
  );
}

export default DeliveryHeader;
