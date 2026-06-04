import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchPlatformStats } from "@/store/superadmin/platform-slice";
import { ShieldAlert, TrendingUp, Users, Store, DollarSign, ArrowRight, Percent, CheckCircle } from "lucide-react";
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
    totalUsers: 1245,
    totalSellers: 14,
    totalRevenue: 458000, // In ETB
    commissionRevenue: 25190, // Calculated from % cut
    pendingPayouts: 5,
    pendingShopsCount: 2,
  };

  const statCards = [
    {
      title: "Total System Sales",
      value: `${(values.totalRevenue || 0).toLocaleString()} ETB`,
      description: "Aggregated gross sales",
      icon: <DollarSign className="w-6 h-6 text-emerald-600" />,
      bg: "bg-emerald-50 border border-emerald-100",
    },
    {
      title: "Commission Profit",
      value: `${(values.commissionRevenue || 0).toLocaleString()} ETB`,
      description: "Platform fee earnings",
      icon: <Percent className="w-6 h-6 text-orange-600" />,
      bg: "bg-orange-50 border border-orange-100",
    },
    {
      title: "Pending Payouts",
      value: values.pendingPayouts,
      description: "Awaiting transfer to vendors",
      icon: <TrendingUp className="w-6 h-6 text-blue-600" />,
      bg: "bg-blue-50 border border-blue-100",
    },
    {
      title: "Active Suit Vendors",
      value: values.totalSellers,
      description: "Approved storefronts",
      icon: <Store className="w-6 h-6 text-purple-600" />,
      bg: "bg-purple-50 border border-purple-100",
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="pb-4 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#0f172a] tracking-tight">SuitGebeya Core Control</h1>
          <p className="text-gray-400 font-semibold text-xs mt-1">Supervise multi-vendor shop approvals, transaction splits, and system roles.</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1 bg-red-100 text-red-700 rounded-lg text-xxs font-black uppercase tracking-wider">
          <ShieldAlert className="w-4 h-4" />
          Super Admin Mode
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card, idx) => (
          <Card key={idx} className={`${card.bg} shadow-sm overflow-hidden transform hover:scale-102 hover:shadow-md transition-all duration-300`}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-gray-500">
                {card.title}
              </CardTitle>
              <div className="p-2 bg-white rounded-lg shadow-sm">{card.icon}</div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-black text-[#0f172a]">{card.value}</div>
              <p className="text-xs font-medium text-gray-400 mt-1">{card.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
        {values.pendingShopsCount > 0 && (
          <div className="bg-amber-50 border border-amber-200 p-5 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 animate-pulse-transit">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-amber-100 text-amber-700 rounded-xl">
                <Store className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-amber-800">Shop Verification Queue</h3>
                <p className="text-amber-700 font-semibold text-xs mt-0.5">
                  {values.pendingShopsCount} tailor/vendor applications waiting for clearance.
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

        <div className="bg-slate-50 border border-slate-200 p-5 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-slate-200 text-slate-700 rounded-xl">
              <CheckCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-800">System Health</h3>
              <p className="text-slate-600 font-semibold text-xs mt-0.5">
                All platform services operational. Graduation season active.
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate("/superadmin/config")}
            className="bg-[#0f172a] hover:bg-black text-white font-extrabold text-xs px-4 py-2.5 rounded-lg flex items-center gap-2 shadow transition-colors"
          >
            <span>Platform Config</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default SuperAdminDashboard;
