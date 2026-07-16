import ProductImageUpload from "@/components/admin-view/image-upload";
import { Button } from "@/components/ui/button";
import { addFeatureImage, getFeatureImages, deleteFeatureImage } from "@/store/common-slice";
import { fetchAdminDashboard } from "@/store/admin/users-slice";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Store, ShoppingBag, ArrowRight, Package, DollarSign, BarChart3 } from "lucide-react";
import { useNavigate } from "react-router-dom";

const money = (v) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(v || 0));

function AdminDashboard() {
  const [imageFile, setImageFile] = useState(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState("");
  const [imageLoadingState, setImageLoadingState] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { featureImageList } = useSelector((state) => state.commonFeature);
  const { dashboard } = useSelector((state) => state.adminUsers);

  function handleUploadFeatureImage() {
    dispatch(addFeatureImage(uploadedImageUrl)).then((data) => {
      if (data?.payload?.success) {
        dispatch(getFeatureImages());
        setImageFile(null);
        setUploadedImageUrl("");
      }
    });
  }

  function handleDeleteFeatureImage(id) {
    dispatch(deleteFeatureImage(id)).then((data) => {
      if (data?.payload?.success) {
        dispatch(getFeatureImages());
      }
    });
  }

  useEffect(() => {
    dispatch(getFeatureImages());
    dispatch(fetchAdminDashboard());
  }, [dispatch]);

  const counts = dashboard?.counts || {};
  const orders = dashboard?.orders || {};
  const topCategories = dashboard?.topCategories || [];
  const recentOrders = dashboard?.recentOrders || [];

  const statCards = [
    {
      title: "Total Sellers",
      value: counts.totalSellers ?? "—",
      description: `${counts.activeShops ?? 0} active shops`,
      icon: <Store className="w-6 h-6 text-blue-600" />,
      bg: "bg-blue-50 border border-blue-100",
      action: () => navigate("/admin/sellers"),
      actionLabel: "Manage Sellers",
    },
    {
      title: "Registered Users",
      value: counts.totalUsers ?? "—",
      description: `${counts.bannedUsers ?? 0} suspended`,
      icon: <Users className="w-6 h-6 text-blue-600" />,
      bg: "bg-slate-50 border border-slate-100",
      action: () => navigate("/admin/users"),
      actionLabel: "View Users",
    },
    {
      title: "Total Orders",
      value: orders.totalOrders ?? "—",
      description: `${money(orders.totalRevenue)} revenue`,
      icon: <ShoppingBag className="w-6 h-6 text-blue-600" />,
      bg: "bg-emerald-50 border border-emerald-100",
      action: () => navigate("/admin/orders"),
      actionLabel: "View Orders",
    },
    {
      title: "Products",
      value: counts.totalProducts ?? "—",
      description: `${counts.pendingShops ?? 0} shops pending`,
      icon: <Package className="w-6 h-6 text-blue-600" />,
      bg: "bg-amber-50 border border-amber-100",
      action: () => navigate("/admin/products"),
      actionLabel: "View Products",
    },
  ];

  return (
    <div className="space-y-8 animate-fade-in p-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold text-[#0f172a] tracking-tight">Admin Dashboard</h1>
        <p className="text-gray-500 font-semibold text-sm">Live overview of Hachaaluu Protocols marketplace operations.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {statCards.map((card, idx) => (
          <Card key={idx} className={`${card.bg} shadow-sm overflow-hidden transform hover:scale-102 hover:shadow-md transition-all duration-300 flex flex-col justify-between`}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-gray-500">
                {card.title}
              </CardTitle>
              <div className="p-2 bg-white rounded-lg shadow-sm">{card.icon}</div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-black text-[#0f172a]">{card.value}</div>
              <p className="text-xs font-medium text-gray-400 mt-1 mb-4">{card.description}</p>
              <Button onClick={card.action} variant="outline" size="sm" className="w-full justify-between bg-white/50 hover:bg-white border-0 shadow-sm font-bold text-[#0f172a]">
                {card.actionLabel}
                <ArrowRight className="w-4 h-4 ml-2 text-gray-400" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Analytics row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="border border-gray-100 bg-white shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg font-extrabold text-[#0f172a]">Top Categories</CardTitle>
            <BarChart3 className="h-5 w-5 text-blue-600" />
          </CardHeader>
          <CardContent>
            {topCategories.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">No sales data yet.</p>
            ) : (
              <div className="space-y-3">
                {topCategories.map((c, i) => {
                  const max = topCategories[0].units || 1;
                  const pct = Math.round((c.units / max) * 100);
                  return (
                    <div key={c.category || i} className="flex items-center gap-3">
                      <span className="w-28 shrink-0 truncate text-xs font-bold text-slate-600">{c.category}</span>
                      <div className="h-2 flex-1 rounded-full bg-slate-100">
                        <div className="h-2 rounded-full bg-blue-500" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-10 text-right text-xs font-black text-slate-900">{c.units}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border border-gray-100 bg-white shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg font-extrabold text-[#0f172a]">Platform Commission</CardTitle>
            <DollarSign className="h-5 w-5 text-emerald-600" />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-4">
              <p className="text-xs font-black uppercase text-emerald-700">Total commission earned</p>
              <p className="mt-1 text-2xl font-black text-emerald-900">{money(orders.totalCommission)}</p>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-black uppercase text-slate-500">Recent orders</p>
              {recentOrders.length === 0 ? (
                <p className="text-sm text-slate-400">No orders yet.</p>
              ) : (
                recentOrders.map((o) => (
                  <div key={o._id} className="flex items-center justify-between rounded-md border border-slate-100 px-3 py-2 text-xs">
                    <span className="font-bold text-slate-700">#{String(o._id).slice(-6).toUpperCase()}</span>
                    <span className="text-slate-500">{o.orderStatus}</span>
                    <span className="font-black text-slate-900">{money(o.totalAmount)}</span>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="bg-white border border-gray-100 p-6 rounded-2xl shadow-sm space-y-6">
        <div className="flex flex-col gap-2 border-b border-gray-100 pb-4">
          <h2 className="text-xl font-extrabold text-[#0f172a] tracking-tight">Featured Banner Management</h2>
          <p className="text-gray-500 font-semibold text-xs">Upload promotional banners for the graduation season homepage carousel.</p>
        </div>
        
        <ProductImageUpload
          imageFile={imageFile}
          setImageFile={setImageFile}
          uploadedImageUrl={uploadedImageUrl}
          setUploadedImageUrl={setUploadedImageUrl}
          setImageLoadingState={setImageLoadingState}
          imageLoadingState={imageLoadingState}
          isCustomStyling={true}
        />
        <Button onClick={handleUploadFeatureImage} className="w-full bg-blue-600 text-white hover:bg-blue-700 font-bold h-12">
          Upload Banner Image
        </Button>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mt-5">
          {featureImageList && featureImageList.length > 0
            ? featureImageList.map((featureImgItem) => (
                <div key={featureImgItem._id || featureImgItem.image} className="relative group overflow-hidden rounded-xl border border-gray-200">
                  <img
                    src={featureImgItem.image}
                    className="w-full h-[200px] object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Button
                      onClick={() => handleDeleteFeatureImage(featureImgItem._id)}
                      className="bg-red-600 hover:bg-red-700 text-white font-bold"
                      size="sm"
                    >
                      Delete Banner
                    </Button>
                  </div>
                </div>
              ))
            : null}
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
