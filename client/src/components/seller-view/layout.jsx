import { Outlet } from "react-router-dom";
import SellerSideBar from "./sidebar";
import SellerHeader from "./header";
import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { refreshUser } from "@/store/auth-slice";

function SellerLayout() {
  const [openSidebar, setOpenSidebar] = useState(false);
  const dispatch = useDispatch();

  /* Pull a fresh user payload once on portal mount so the sidebar's
     verification gate reflects the latest admin decision. Uses
     refreshUser (NOT checkAuth) so we never flip the global
     `authChecking` flag — that flag re-mounts the app shell and would
     create a render loop. */
  useEffect(() => {
    dispatch(refreshUser());
  }, [dispatch]);

  return (
    <div className="flex min-h-screen w-full bg-slate-50">
      <SellerSideBar open={openSidebar} setOpen={setOpenSidebar} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <SellerHeader setOpen={setOpenSidebar} />
        <main className="flex-1 flex-col flex bg-slate-50 p-4 md:p-6 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default SellerLayout;
