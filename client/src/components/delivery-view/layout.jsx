import { Outlet } from "react-router-dom";
import DeliverySideBar from "./sidebar";
import DeliveryHeader from "./header";
import { useState } from "react";

function DeliveryLayout() {
  const [openSidebar, setOpenSidebar] = useState(false);

  return (
    <div className="flex min-h-screen w-full bg-slate-50">
      {/* Delivery Sidebar */}
      <DeliverySideBar open={openSidebar} setOpen={setOpenSidebar} />
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Delivery Header */}
        <DeliveryHeader setOpen={setOpenSidebar} />
        <main className="flex-1 flex-col flex bg-slate-50 p-4 md:p-6 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default DeliveryLayout;
