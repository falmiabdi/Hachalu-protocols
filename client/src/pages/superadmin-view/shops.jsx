import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchShopsQueue, reviewShop } from "@/store/superadmin/platform-slice";
import { ClipboardList, Check, X, Store, AlertCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function SuperAdminShops() {
  const dispatch = useDispatch();
  const { shops, isLoading } = useSelector((state) => state.superadminPlatform);

  useEffect(() => {
    dispatch(fetchShopsQueue());
  }, [dispatch]);

  const handleReview = (shopId, status) => {
    dispatch(reviewShop({ shopId, status })).then(() => {
      dispatch(fetchShopsQueue());
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="pb-4 border-b border-gray-100">
        <h1 className="text-3xl font-extrabold text-[#171e2b] tracking-tight">Shop Approvals</h1>
        <p className="text-gray-400 font-semibold text-xs mt-1">Review onboarding documentation, storefront identities, and approve vendors.</p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-24 bg-gray-200" />
          <Skeleton className="h-24 bg-gray-200" />
        </div>
      ) : shops.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-16 bg-white border border-dashed rounded-xl shadow-sm">
          <div className="p-4 bg-[#ddb3a3]/10 rounded-full text-[#ddb3a3] mb-4">
            <ClipboardList className="w-12 h-12" />
          </div>
          <h2 className="text-[#171e2b] font-bold text-lg">Queue is Empty</h2>
          <p className="text-gray-400 font-medium text-sm mt-1 max-w-sm text-center">
            No new shop registrations require approval at this time.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {shops.map((shop) => (
            <Card
              key={shop._id}
              className="overflow-hidden border border-gray-100 bg-white rounded-xl shadow-sm hover:shadow-md transition-all duration-300"
            >
              <CardContent className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-[#ddb3a3]/10 text-[#171e2b] rounded-xl">
                    <Store className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm text-[#171e2b]">{shop.name}</h3>
                    <p className="text-xs text-gray-400 mt-1 max-w-md">{shop.description}</p>
                    <div className="flex items-center gap-2 mt-2 text-xxs font-bold text-gray-400">
                      <span>Category: {shop.category}</span>
                      <span>•</span>
                      <span>Owner ID: {shop.owner}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => handleReview(shop._id, "verified")}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-4 py-2 rounded-lg flex items-center gap-2 shadow transition-colors"
                  >
                    <Check className="w-4 h-4" />
                    <span>Approve</span>
                  </button>
                  <button
                    onClick={() => handleReview(shop._id, "rejected")}
                    className="bg-transparent hover:bg-rose-50 border border-rose-200 text-rose-600 font-extrabold text-xs px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
                  >
                    <X className="w-4 h-4" />
                    <span>Reject</span>
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default SuperAdminShops;
