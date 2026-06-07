import { AlignJustify, LogOut, Truck, User } from "lucide-react";
import { Button } from "../ui/button";
import { useDispatch, useSelector } from "react-redux";
import { logoutUser } from "@/store/auth-slice";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

import { LanguageSwitcher } from "../common/language-switcher";
import ThemeToggle from "../common/theme-toggle";

function DeliveryHeader({ setOpen }) {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  function handleLogout() {
    dispatch(logoutUser());
  }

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
        <Truck className="w-6 h-6 text-[#0f172a] hidden lg:block" />
        <h2 className="text-[#0f172a] font-bold text-lg hidden md:block">
          Delivery Hub
        </h2>
      </div>

      <div className="flex items-center gap-5">
        <ThemeToggle />
        <LanguageSwitcher />
        <div className="flex items-center gap-3 border-r border-gray-150 pr-5">
          <Avatar className="h-9 w-9 border-2 border-[#f59e0b] hover:scale-105 transition-transform cursor-pointer">
            <AvatarFallback className="bg-[#0f172a] text-[#f59e0b] font-bold text-sm">
              {user?.userName ? user.userName.substring(0, 2).toUpperCase() : <User className="w-4 h-4" />}
            </AvatarFallback>
          </Avatar>
          <div className="hidden sm:flex flex-col text-left">
            <span className="text-[#0f172a] font-bold text-sm leading-tight">
              {user?.userName || "Courier"}
            </span>
            <span className="text-gray-400 font-semibold text-xs leading-none">
              Delivery Agent
            </span>
          </div>
        </div>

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

export default DeliveryHeader;
