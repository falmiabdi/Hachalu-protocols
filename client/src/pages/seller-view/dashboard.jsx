import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchSellerDashboard } from "@/store/seller/shop-slice";
import { useNavigate } from "react-router-dom";
import {
  TrendingUp,
  ShoppingBag,
  DollarSign,
  Clock,
  CheckCircle,
  Truck,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

function SellerDashboard() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { dashboardStats, isLoading } = useSelector((state) => state.sellerShop);
  const user = useSelector((state) => state.auth.user);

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
    verificationStatus: "pending",
    statusBreakdown: {
      pending: 4,
      processing: 8,
      shipped: 15,
      delivered: 21,
    },
  };

  const verificationStatus = user?.verificationStatus || stats.verificationStatus;

  const statCards = [
    {
      title: "Total Revenue",
      value: `$${(stats.totalRevenue || 0).toFixed(2)}`,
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
      {/* Welcome Section */}
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold text-[#171e2b] tracking-tight">
          Welcome back, Vendor!
        </h1>
        <p className="text-gray-500 font-semibold text-sm">
          Here's an overview of your shop metrics and order performance.
        </p>
      </div>

      {/* Shop Status Section */}
      {verificationStatus === "pending" && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="pt-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h3 className="font-bold text-blue-900">Complete Your Shop Profile</h3>
                  <p className="text-blue-800 text-sm mt-1">
                    Please fill in your shop details to continue. This information will help customers find and trust your shop.
                  </p>
                </div>
              </div>
              <Button
                onClick={() => navigate("/seller/shop")}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold whitespace-nowrap"
              >
                Complete Profile
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {verificationStatus === "submitted" && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="font-bold text-amber-900">Profile Submitted for Review</h3>
                <p className="text-amber-800 text-sm mt-1">
                  Your shop profile has been submitted for admin verification. You'll be notified once approved.
                  Typical review time: 24-48 hours.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {verificationStatus === "rejected" && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h3 className="font-bold text-red-900">Shop Verification Rejected</h3>
                  <p className="text-red-800 text-sm mt-2">
                    Please review the feedback and make the necessary changes to your profile, then resubmit.
                  </p>
                </div>
              </div>
              <Button
                onClick={() => navigate("/seller/shop")}
                className="bg-red-600 hover:bg-red-700 text-white font-semibold whitespace-nowrap"
              >
                Edit & Resubmit
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {verificationStatus === "verified" && (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="font-bold text-green-900">Shop Verified!</h3>
                <p className="text-green-800 text-sm mt-1">
                  Congratulations! Your shop is verified. You can now upload products, receive orders, and start selling.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Primary stats - only show if verified */}
      {verificationStatus === "verified" && (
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
      )}

      {/* Order lifecycle state metrics - only show if verified */}
      {verificationStatus === "verified" && (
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
      )}
    </div>
  );
}

export default SellerDashboard;
