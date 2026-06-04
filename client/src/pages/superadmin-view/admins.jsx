import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAllAdmins, createAdminUser } from "@/store/superadmin/platform-slice";
import { Users, UserPlus, ShieldAlert, Key } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function SuperAdminAdmins() {
  const dispatch = useDispatch();
  const { admins, isLoading } = useSelector((state) => state.superadminPlatform);

  useEffect(() => {
    dispatch(fetchAllAdmins());
  }, [dispatch]);

  const defaultAdmins = admins.length > 0 ? admins : [
    { _id: "1", userName: "system_admin", email: "admin@marketplace.com", role: "admin" },
    { _id: "2", userName: "super_root", email: "super@marketplace.com", role: "superadmin" },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="pb-4 border-b border-gray-100 flex flex-row justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-[#0f172a] tracking-tight">System Staff</h1>
          <p className="text-gray-400 font-semibold text-xs mt-1">Register administrative support agents and audit master authorization roles.</p>
        </div>
        <Button className="bg-[#0f172a] text-[#f59e0b] hover:bg-[#0f172a]/90 font-bold flex gap-2 items-center rounded-lg shadow-md accent-button">
          <UserPlus className="w-5 h-5" />
          <span>New Admin</span>
        </Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 bg-gray-200" />
      ) : (
        <div className="space-y-4">
          {defaultAdmins.map((admin) => (
            <Card
              key={admin._id}
              className="overflow-hidden border border-gray-100 bg-white rounded-xl shadow-sm hover:shadow-md transition-all duration-300"
            >
              <CardContent className="p-6 flex flex-row items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-[#0f172a]/5 text-[#0f172a] rounded-xl">
                    <Key className="w-6 h-6 animate-pulse" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm text-[#0f172a]">{admin.userName}</h3>
                    <p className="text-xxs text-gray-400 font-semibold mt-1">{admin.email}</p>
                  </div>
                </div>

                <div className={`px-3 py-1 rounded-full text-xxs font-black uppercase ${
                  admin.role === "superadmin"
                    ? "bg-red-50 text-red-600 border border-red-100"
                    : "bg-[#f59e0b]/20 text-[#0f172a] border border-[#f59e0b]/30"
                }`}>
                  {admin.role}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default SuperAdminAdmins;
