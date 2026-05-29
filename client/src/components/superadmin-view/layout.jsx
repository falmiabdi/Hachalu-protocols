import { Outlet } from "react-router-dom";
import SuperAdminSideBar from "./sidebar";
import SuperAdminHeader from "./header";
import { useState } from "react";

function SuperAdminLayout() {
  const [openSidebar, setOpenSidebar] = useState(false);

  return (
    <div className="flex min-h-screen w-full bg-slate-50">
      {/* SuperAdmin Sidebar */}
      <SuperAdminSideBar open={openSidebar} setOpen={setOpenSidebar} />
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* SuperAdmin Header */}
        <SuperAdminHeader setOpen={setOpenSidebar} />
        <main className="flex-1 flex-col flex bg-slate-50 p-4 md:p-6 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default SuperAdminLayout;
