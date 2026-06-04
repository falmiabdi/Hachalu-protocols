import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchShopsQueue, reviewShop } from "@/store/superadmin/platform-slice";
import { ClipboardList, Check, X, Store, AlertCircle, MapPin, Phone, Mail } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";

function SuperAdminShops() {
  const dispatch = useDispatch();
  const { shops, isLoading } = useSelector((state) => state.superadminPlatform);
  const { toast } = useToast();

  const [selectedShop, setSelectedShop] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");

  useEffect(() => {
    dispatch(fetchShopsQueue());
  }, [dispatch]);

  const handleApprove = (shopId) => {
    dispatch(reviewShop({ shopId, status: "verified" })).then((data) => {
      if (data?.payload?.success) {
        toast({
          title: "Shop Approved",
          description: "The seller has been notified and can now start listing products.",
        });
        dispatch(fetchShopsQueue());
        setSelectedShop(null);
      }
    });
  };

  const handleReject = (shopId) => {
    if (!rejectionReason.trim()) {
      toast({
        title: "Rejection Reason Required",
        description: "Please provide a reason for rejecting this shop.",
        variant: "destructive",
      });
      return;
    }

    dispatch(reviewShop({ shopId, status: "rejected", rejectionReason })).then((data) => {
      if (data?.payload?.success) {
        toast({
          title: "Shop Rejected",
          description: "The seller has been notified of the rejection.",
        });
        dispatch(fetchShopsQueue());
        setSelectedShop(null);
        setRejectionReason("");
      }
    });
  };

  return (
    <div className="space-y-6 animate-fade-in p-6">
      <div className="pb-4 border-b border-gray-100">
        <h1 className="text-3xl font-extrabold text-[#0f172a] tracking-tight">Shop Approvals</h1>
        <p className="text-gray-400 font-semibold text-xs mt-1">
          Review pending seller registrations and verify shop details before they can list products.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 bg-gray-200 rounded-xl" />
          ))}
        </div>
      ) : shops && shops.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-16 bg-white border border-dashed rounded-xl shadow-sm">
          <div className="p-4 bg-emerald-100 rounded-full text-emerald-600 mb-4">
            <ClipboardList className="w-12 h-12" />
          </div>
          <h2 className="text-[#0f172a] font-bold text-lg">All Clear!</h2>
          <p className="text-gray-400 font-medium text-sm mt-1 max-w-sm text-center">
            No pending shop approvals at this time. All registered sellers have been reviewed.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Shops List */}
          <div className="lg:col-span-1 space-y-3 max-h-96 overflow-y-auto">
            {shops && shops.map((shop) => (
              <Card
                key={shop._id}
                onClick={() => setSelectedShop(shop)}
                className={`cursor-pointer border transition-all ${
                  selectedShop?._id === shop._id
                    ? "border-orange-500 bg-orange-50"
                    : "border-gray-200 hover:border-gray-300"
                }`}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-orange-100 text-orange-600 rounded-lg">
                      <Store className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-sm text-[#0f172a] truncate">
                        {shop.shopName || "Unnamed Shop"}
                      </h3>
                      <p className="text-xs text-gray-500 mt-1">
                        {shop.sellerId?.userName || "Unknown Seller"}
                      </p>
                      <div className="mt-2 inline-block px-2 py-1 text-xs font-semibold rounded">
                        <span className="text-amber-700 bg-amber-100 px-2 py-1 rounded">
                          Pending Review
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Shop Details & Actions */}
          <div className="lg:col-span-2">
            {selectedShop ? (
              <Card className="border-gray-200 bg-white rounded-xl shadow-md">
                <CardHeader className="border-b bg-gray-50 p-6">
                  <h2 className="text-xl font-bold text-[#0f172a]">{selectedShop.shopName}</h2>
                  <p className="text-sm text-gray-600 mt-2">
                    Seller: <span className="font-semibold">{selectedShop.sellerId?.userName}</span>
                  </p>
                  <p className="text-sm text-gray-600">
                    Email: <span className="font-semibold">{selectedShop.sellerId?.email}</span>
                  </p>
                </CardHeader>

                <CardContent className="p-6 space-y-6">
                  {/* Shop Details */}
                  <div className="space-y-4">
                    <h3 className="font-bold text-sm text-[#0f172a]">Shop Information</h3>

                    <div>
                      <label className="text-xs font-semibold text-gray-600 flex items-center gap-1">
                        <Phone className="w-4 h-4" /> Phone Number
                      </label>
                      <p className="text-sm mt-1 text-gray-700">{selectedShop.phone || "Not provided"}</p>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-gray-600 flex items-center gap-1">
                        <MapPin className="w-4 h-4" /> Location
                      </label>
                      <p className="text-sm mt-1 text-gray-700">
                        {selectedShop.location?.city}, {selectedShop.location?.region}
                        {selectedShop.location?.address && ` - ${selectedShop.location.address}`}
                      </p>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-gray-600">Description</label>
                      <p className="text-sm mt-1 text-gray-700">{selectedShop.description || "No description provided"}</p>
                    </div>
                  </div>

                  {/* Seller Info */}
                  <div className="space-y-4 border-t pt-4">
                    <h3 className="font-bold text-sm text-[#0f172a]">Seller Information</h3>

                    <div>
                      <label className="text-xs font-semibold text-gray-600">Business Name</label>
                      <p className="text-sm mt-1 text-gray-700">{selectedShop.sellerId?.sellerInfo?.businessName || "N/A"}</p>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-gray-600">Category</label>
                      <p className="text-sm mt-1 text-gray-700">{selectedShop.sellerId?.sellerInfo?.sellerCategory || "N/A"}</p>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-gray-600">Joined Date</label>
                      <p className="text-sm mt-1 text-gray-700">
                        {selectedShop.sellerId?.sellerInfo?.joinedDate
                          ? new Date(selectedShop.sellerId.sellerInfo.joinedDate).toLocaleDateString()
                          : "N/A"}
                      </p>
                    </div>
                  </div>

                  {/* Rejection Reason (if rejecting) */}
                  <div className="space-y-4 border-t pt-4">
                    <h3 className="font-bold text-sm text-[#0f172a]">Action</h3>

                    <div>
                      <label className="text-xs font-semibold text-gray-600">
                        Rejection Reason (if rejecting)
                      </label>
                      <Textarea
                        placeholder="Explain why this shop is being rejected..."
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        className="mt-2 text-sm"
                        rows={3}
                      />
                    </div>

                    <div className="flex gap-3">
                      <Button
                        onClick={() => handleApprove(selectedShop._id)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white flex-1"
                      >
                        <Check className="w-4 h-4 mr-2" /> Approve Shop
                      </Button>
                      <Button
                        onClick={() => handleReject(selectedShop._id)}
                        variant="outline"
                        className="border-red-200 text-red-600 hover:bg-red-50 flex-1"
                      >
                        <X className="w-4 h-4 mr-2" /> Reject Shop
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="flex items-center justify-center h-96 border border-dashed border-gray-300 rounded-xl bg-gray-50">
                <p className="text-gray-500 text-sm">Select a shop to review details</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default SuperAdminShops;
