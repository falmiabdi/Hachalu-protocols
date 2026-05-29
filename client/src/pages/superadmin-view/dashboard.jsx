import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchPlatformStats } from "@/store/superadmin/platform-slice";
import { ShieldAlert, TrendingUp, Users, Store, DollarSign, ArrowRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "react-router-dom";

function SuperAdminDashboard() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { stats, isLoading } = useSelector((state) => state.superadminPlatform);

  useEffect(() => {
    dispatch(fetchPlatformStats());
  }, [dispatch]);

  if (isLoading) {
    return <Skeleton className="h-64 bg-gray-200" />;
  }

  const values = stats || {
    totalUsers: 248,
    totalSellers: 19,
    totalRevenue: 15840.5,
    pendingShopsCount: 3,
  };

  const statCards = [
    {
      title: "System Revenue",
      value: `$${values.totalRevenue.toLocaleString()}`,
      description: "Aggregated gross sales",
      icon: <DollarSign className="w-6 h-6 text-red-600" />,
      bg: "bg-red-50 border border-red-100",
    },
    {
      title: "Active Vendors",
      value: values.totalSellers,
      description: "Approved storefront operators",
      icon: <Store className="w-6 h-6 text-[#171e2b]" />,
      bg: "bg-[#ddb3a3]/10 border border-[#ddb3a3]/20",
    },
    {
      title: "Platform Citizens",
      value: values.totalUsers,
      description: "Registered buyers & agents",
      icon: <Users className="w-6 h-6 text-[#171e2b]" />,
      bg: "bg-slate-50 border border-slate-200",
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="pb-4 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#171e2b] tracking-tight">Root Control Center</h1>
          <p className="text-gray-400 font-semibold text-xs mt-1">Supervise multi-vendor shop approvals, transaction splits, and system roles.</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1 bg-red-100 text-red-700 rounded-lg text-xxs font-black uppercase tracking-wider">
          <ShieldAlert className="w-4 h-4" />
          Super Admin Mode
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {statCards.map((card, idx) => (
          <Card key={idx} className={`${card.bg} shadow-sm overflow-hidden transform hover:scale-102 hover:shadow-md transition-all duration-300`}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-gray-500">
                {card.title}
              </CardTitle>
              <div className="p-2 bg-white rounded-lg shadow-sm">{card.icon}</div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-black text-[#171e2b]">{card.value}</div>
              <p className="text-xs font-medium text-gray-400 mt-1">{card.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {values.pendingShopsCount > 0 && (
        <div className="bg-amber-50 border border-amber-200 p-5 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 mt-8 animate-pulse-transit">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-amber-100 text-amber-700 rounded-xl">
              <Store className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-amber-800">Shop Verification Queue</h3>
              <p className="text-amber-700 font-semibold text-xs mt-0.5">
                There are {values.pendingShopsCount} vendor storefront application requests waiting for your clearance.
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate("/superadmin/shops")}
            className="bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-xs px-4 py-2.5 rounded-lg flex items-center gap-2 shadow transition-colors"
          >
            <span>Review Applications</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export default SuperAdminDashboard;
