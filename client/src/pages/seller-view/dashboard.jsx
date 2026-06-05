import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  CheckCircle,
  CheckCircle2,
  Clock,
  DollarSign,
  PackagePlus,
  ReceiptText,
  ShieldCheck,
  ShoppingBag,
  Store,
  TrendingUp,
  Truck,
  WalletCards,
} from "lucide-react";
import { fetchSellerDashboard } from "@/store/seller/shop-slice";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import VerifiedBadge from "@/components/common/verified-badge";

const money = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(value || 0));

function countStatus(breakdown, key) {
  return Number(breakdown?.[key] || 0);
}

function StatusBanner({ status, navigate }) {
  const banners = {
    pending: {
      icon: AlertCircle,
      title: "Complete your shop profile",
      text: "Add your shop location, phone, description, logo and banner so an admin can review your seller account.",
      action: "Complete profile",
      className: "border-blue-200 bg-blue-50 text-blue-900",
      button: "bg-blue-600 hover:bg-blue-700 text-white",
    },
    submitted: {
      icon: Clock,
      title: "Profile submitted for review",
      text: "Your shop is waiting for admin verification. You can keep polishing your profile while review is in progress.",
      action: "View profile",
      className: "border-amber-200 bg-amber-50 text-amber-900",
      button: "bg-amber-600 hover:bg-amber-700 text-white",
    },
    rejected: {
      icon: AlertCircle,
      title: "Shop verification rejected",
      text: "Review the admin feedback, update your shop details, and submit again for verification.",
      action: "Fix profile",
      className: "border-red-200 bg-red-50 text-red-900",
      button: "bg-red-600 hover:bg-red-700 text-white",
    },
    verified: {
      icon: CheckCircle2,
      title: "Shop verified",
      text: "Your seller account is approved. You can add products, manage customer orders, and track payment activity.",
      action: "Add product",
      className: "border-emerald-200 bg-emerald-50 text-emerald-900",
      button: "bg-emerald-600 hover:bg-emerald-700 text-white",
      path: "/seller/products",
    },
  };

  const banner = banners[status] || banners.pending;
  const Icon = banner.icon;

  return (
    <Card className={`${banner.className} border`}>
      <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3">
          <Icon className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <h3 className="font-extrabold">{banner.title}</h3>
            <p className="mt-1 text-sm font-medium opacity-90">{banner.text}</p>
          </div>
        </div>
        <Button
          onClick={() => navigate(banner.path || "/seller/shop")}
          className={`${banner.button} whitespace-nowrap font-bold`}
        >
          {banner.action}
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </CardContent>
    </Card>
  );
}

function SellerDashboard() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { dashboardStats, isLoading } = useSelector((state) => state.sellerShop);
  const user = useSelector((state) => state.auth.user);

  useEffect(() => {
    dispatch(fetchSellerDashboard());
  }, [dispatch]);

  if (isLoading && !dashboardStats) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-14 w-72 bg-gray-200" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Skeleton className="h-32 bg-gray-200" />
          <Skeleton className="h-32 bg-gray-200" />
          <Skeleton className="h-32 bg-gray-200" />
        </div>
        <Skeleton className="h-72 bg-gray-200" />
      </div>
    );
  }

  const stats = dashboardStats || {};
  const breakdown = stats.orderStatusBreakdown || stats.statusBreakdown || {};
  const verificationStatus = stats.verificationStatus || user?.verificationStatus || "pending";
  const recentOrders = Array.isArray(stats.recentOrders) ? stats.recentOrders : [];
  const topProducts = Array.isArray(stats.topProducts) ? stats.topProducts : [];

  const pendingOrders = countStatus(breakdown, "pending");
  const processingOrders = countStatus(breakdown, "processing");
  const shippedOrders = countStatus(breakdown, "shipped");
  const deliveredOrders = countStatus(breakdown, "delivered");
  const completedOrders = countStatus(breakdown, "completed");
  const payableRevenue = stats.totalRevenue || 0;
  const snapshot = stats.paymentSnapshot || {};
  const estimatedPendingPayout =
    snapshot.estimatedPendingPayout ??
    recentOrders.reduce((sum, order) => sum + Number(order.mySubOrder?.subTotal || 0), 0);

  const statCards = [
    {
      title: "Total revenue",
      value: money(payableRevenue),
      description: "Seller order value tracked for this shop",
      icon: DollarSign,
      className: "border-emerald-100 bg-emerald-50",
    },
    {
      title: "Products",
      value: stats.totalProducts || 0,
      description: "Published listings in your inventory",
      icon: ShoppingBag,
      className: "border-sky-100 bg-sky-50",
    },
    {
      title: "Orders",
      value: stats.totalOrders || 0,
      description: "Customer sub-orders for this shop",
      icon: TrendingUp,
      className: "border-amber-100 bg-amber-50",
    },
  ];

  const actionCards = [
    {
      title: "Add product",
      text: "Create a new listing with images, price, stock and category.",
      icon: PackagePlus,
      path: "/seller/products",
      disabled: verificationStatus !== "verified",
    },
    {
      title: "See orders",
      text: "Open customer orders, update processing status, and prepare shipments.",
      icon: ReceiptText,
      path: "/seller/orders",
    },
    {
      title: "Manage payments",
      text: "Review paid orders, COD balances, and estimated seller payouts.",
      icon: WalletCards,
      path: "/seller/payments",
    },
    {
      title: "Shop profile",
      text: "Update business details, images, contact and location information.",
      icon: Store,
      path: "/seller/shop",
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-3 border-b border-gray-100 pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex items-center gap-4">
          {/* Manager profile photo */}
          {stats.managerPhoto ? (
            <img
              src={stats.managerPhoto}
              alt={stats.managerName || "Manager"}
              className="h-16 w-16 shrink-0 rounded-full border-2 border-blue-100 object-cover shadow-sm"
            />
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-slate-100 bg-slate-100 text-xl font-extrabold text-slate-400">
              {(user?.userName || "S").charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <p className="text-xs font-black uppercase tracking-wide text-blue-600">Seller portal</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold tracking-tight text-[#0f172a] lg:text-3xl">
                Welcome back, {user?.userName || "Seller"}
              </h1>
              {verificationStatus === "verified" && <VerifiedBadge size="md" />}
            </div>
            <p className="mt-1 text-sm font-semibold text-gray-500">
              {stats.shopName ? `${stats.shopName} · ` : ""}Manage products, orders, and payments from one place.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => navigate("/seller/orders")}>
            <ReceiptText className="mr-2 h-4 w-4" />
            Orders
          </Button>
          <Button
            onClick={() => navigate("/seller/products")}
            disabled={verificationStatus !== "verified"}
            className="bg-blue-600 text-white hover:bg-blue-700"
          >
            <PackagePlus className="mr-2 h-4 w-4" />
            Add Product
          </Button>
        </div>
      </div>

      <StatusBanner status={verificationStatus} navigate={navigate} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.title} className={`${card.className} rounded-lg shadow-sm`}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-black uppercase text-gray-500">
                  {card.title}
                </CardTitle>
                <div className="rounded-lg bg-white p-2 shadow-sm">
                  <Icon className="h-5 w-5 text-[#0f172a]" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-black text-[#0f172a]">{card.value}</div>
                <p className="mt-1 text-xs font-semibold text-gray-500">{card.description}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.3fr_0.7fr]">
        <Card className="rounded-lg border-gray-200 bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-extrabold text-[#0f172a]">
              Order Status Pipeline
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {[
              { label: "Pending", value: pendingOrders, icon: Clock, className: "bg-amber-50 text-amber-700" },
              { label: "Processing", value: processingOrders, icon: Clock, className: "bg-blue-50 text-blue-700" },
              { label: "Shipped", value: shippedOrders, icon: Truck, className: "bg-indigo-50 text-indigo-700" },
              { label: "Delivered", value: deliveredOrders, icon: CheckCircle, className: "bg-emerald-50 text-emerald-700" },
              { label: "Completed", value: completedOrders, icon: ShieldCheck, className: "bg-slate-50 text-slate-700" },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => navigate("/seller/orders")}
                  className="rounded-lg border border-gray-100 bg-white p-4 text-left shadow-sm transition hover:border-gray-300 hover:shadow-md"
                >
                  <div className={`mb-3 inline-flex rounded-lg p-2 ${item.className}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <p className="text-xs font-black uppercase text-gray-400">{item.label}</p>
                  <p className="mt-1 text-2xl font-black text-[#0f172a]">{item.value}</p>
                </button>
              );
            })}
          </CardContent>
        </Card>

        <Card className="rounded-lg border-gray-200 bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-extrabold text-[#0f172a]">
              Payment Snapshot
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-4">
              <p className="text-xs font-black uppercase text-emerald-700">Total tracked revenue</p>
              <p className="mt-2 text-2xl font-black text-emerald-900">{money(payableRevenue)}</p>
            </div>
            {snapshot.platformCommission != null && (
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-black uppercase text-slate-500">
                  Platform commission ({snapshot.platformFeePercent}%)
                </p>
                <p className="mt-2 text-2xl font-black text-slate-700">
                  − {money(snapshot.platformCommission)}
                </p>
              </div>
            )}
            <div className="rounded-lg border border-blue-100 bg-blue-50 p-4">
              <p className="text-xs font-black uppercase text-blue-700">Estimated pending payout</p>
              <p className="mt-2 text-2xl font-black text-blue-900">{money(estimatedPendingPayout)}</p>
              <p className="mt-1 text-[11px] font-semibold text-blue-700/70">
                Net of commission, on delivered orders awaiting escrow release.
              </p>
            </div>
            <Button
              variant="outline"
              className="w-full justify-between font-bold"
              onClick={() => navigate("/seller/payments")}
            >
              Manage payment activity
              <ArrowRight className="h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Sales analytics — top products */}
      <Card className="rounded-lg border-gray-200 bg-white shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg font-extrabold text-[#0f172a]">
            Top Products by Sales
          </CardTitle>
          <BarChart3 className="h-5 w-5 text-blue-600" />
        </CardHeader>
        <CardContent>
          {topProducts.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              No sales yet. Your best-selling products will appear here.
            </p>
          ) : (
            <div className="space-y-3">
              {topProducts.map((p, i) => {
                const maxUnits = topProducts[0].unitsSold || 1;
                const pct = Math.round((p.unitsSold / maxUnits) * 100);
                return (
                  <div key={p.productId || i} className="flex items-center gap-3">
                    <span className="w-5 text-sm font-black text-slate-400">{i + 1}</span>
                    {p.image ? (
                      <img src={p.image} alt={p.title} className="h-10 w-10 rounded-lg object-cover" />
                    ) : (
                      <div className="h-10 w-10 rounded-lg bg-slate-100" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-800">{p.title || "Product"}</p>
                      <div className="mt-1 h-1.5 w-full rounded-full bg-slate-100">
                        <div className="h-1.5 rounded-full bg-blue-500" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-black text-slate-900">{p.unitsSold} sold</p>
                      <p className="text-[11px] font-semibold text-emerald-600">{money(p.revenue)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {actionCards.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.title}
              type="button"
              disabled={action.disabled}
              onClick={() => navigate(action.path)}
              className="rounded-lg border border-gray-200 bg-white p-5 text-left shadow-sm transition hover:border-blue-200 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
            >
              <div className="mb-4 inline-flex rounded-lg bg-[#0f172a] p-3 text-[#f59e0b]">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="font-extrabold text-[#0f172a]">{action.title}</h3>
              <p className="mt-2 text-sm font-medium leading-6 text-gray-500">{action.text}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default SellerDashboard;
