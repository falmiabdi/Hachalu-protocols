import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchSellerDashboard } from "@/store/seller/shop-slice";
import {
  TrendingUp,
  ShoppingBag,
  DollarSign,
  Clock,
  CheckCircle,
  Truck,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function SellerDashboard() {
  const dispatch = useDispatch();
  const { dashboardStats, isLoading } = useSelector((state) => state.sellerShop);

  useEffect(() => {
    dispatch(fetchSellerDashboard());
  }, [dispatch]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-64 bg-gray-200" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-32 bg-gray-200" />
          <Skeleton className="h-32 bg-gray-200" />
          <Skeleton className="h-32 bg-gray-200" />
        </div>
      </div>
    );
  }

  // Fallbacks if backend doesn't return data yet
  const stats = dashboardStats || {
    totalProducts: 12,
    totalOrders: 48,
    totalRevenue: 2450.0,
    statusBreakdown: {
      pending: 4,
      processing: 8,
      shipped: 15,
      delivered: 21,
    },
  };

  const statCards = [
    {
      title: "Total Revenue",
      value: `$${stats.totalRevenue.toFixed(2)}`,
      description: "Net earnings from all stores",
      icon: <DollarSign className="w-6 h-6 text-[#171e2b]" />,
      bg: "bg-emerald-50 border border-emerald-100",
    },
    {
      title: "Total Products",
      value: stats.totalProducts,
      description: "Active listings in catalog",
      icon: <ShoppingBag className="w-6 h-6 text-[#171e2b]" />,
      bg: "bg-sky-50 border border-sky-100",
    },
    {
      title: "Total Orders",
      value: stats.totalOrders,
      description: "Volume of completed sales",
      icon: <TrendingUp className="w-6 h-6 text-[#171e2b]" />,
      bg: "bg-[#ddb3a3]/10 border border-[#ddb3a3]/20",
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold text-[#171e2b] tracking-tight">
          Welcome back, Vendor!
        </h1>
        <p className="text-gray-500 font-semibold text-sm">
          Here's an overview of your shop metrics and order performance.
        </p>
      </div>

      {/* Primary stats */}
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

      {/* Order lifecycle state metrics */}
      <div className="mt-8">
        <h2 className="text-xl font-bold text-[#171e2b] mb-4">Order Status Pipeline</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="p-3 bg-amber-50 rounded-lg text-amber-600"><Clock className="w-5 h-5" /></div>
            <div>
              <div className="text-xs font-bold text-gray-400 uppercase leading-none">Pending</div>
              <div className="text-2xl font-black text-gray-700 mt-1">{stats.statusBreakdown.pending}</div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="p-3 bg-blue-50 rounded-lg text-blue-600"><Clock className="w-5 h-5" /></div>
            <div>
              <div className="text-xs font-bold text-gray-400 uppercase leading-none">Processing</div>
              <div className="text-2xl font-black text-gray-700 mt-1">{stats.statusBreakdown.processing}</div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="p-3 bg-indigo-50 rounded-lg text-indigo-600"><Truck className="w-5 h-5 animate-pulse" /></div>
            <div>
              <div className="text-xs font-bold text-gray-400 uppercase leading-none">Shipped</div>
              <div className="text-2xl font-black text-gray-700 mt-1">{stats.statusBreakdown.shipped}</div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="p-3 bg-emerald-50 rounded-lg text-emerald-600"><CheckCircle className="w-5 h-5" /></div>
            <div>
              <div className="text-xs font-bold text-gray-400 uppercase leading-none">Delivered</div>
              <div className="text-2xl font-black text-gray-700 mt-1">{stats.statusBreakdown.delivered}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SellerDashboard;
