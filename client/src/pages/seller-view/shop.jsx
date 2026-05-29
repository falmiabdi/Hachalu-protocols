import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchShopProfile } from "@/store/seller/shop-slice";
import { Store, Camera, Edit2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function SellerShopProfile() {
  const dispatch = useDispatch();
  const { shop, isLoading } = useSelector((state) => state.sellerShop);

  useEffect(() => {
    dispatch(fetchShopProfile());
  }, [dispatch]);

  if (isLoading) {
    return <Skeleton className="h-64 bg-gray-200" />;
  }

  const profile = shop || {
    name: "My Marketplace Storefront",
    description: "Welcome to our premium storefront! We deliver unmatched customer support and curated top-quality products.",
    category: "General",
    status: "verified",
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="pb-4 border-b border-gray-100">
        <h1 className="text-3xl font-extrabold text-[#171e2b] tracking-tight">Shop Settings</h1>
        <p className="text-gray-400 font-semibold text-xs mt-1">Configure your public vendor profile, catalog categories, and brand logo.</p>
      </div>

      <Card className="overflow-hidden border border-gray-100 bg-white rounded-2xl shadow-sm">
        {/* Banner placeholder */}
        <div className="relative h-48 bg-gradient-to-r from-[#171e2b] to-[#ddb3a3]/30 flex items-center justify-center p-6 text-white overflow-hidden">
          <div className="absolute inset-0 bg-black/10" />
          <div className="relative flex flex-col items-center text-center">
            <h2 className="text-2xl font-black tracking-tight">{profile.name}</h2>
            <p className="text-xs text-gray-200 mt-1 max-w-md font-semibold">{profile.description}</p>
          </div>
          <button className="absolute bottom-4 right-4 bg-white/10 backdrop-blur hover:bg-white/20 text-white p-2 rounded-full border border-white/20 shadow transition-colors">
            <Camera className="w-4 h-4" />
          </button>
        </div>

        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-[#ddb3a3]/10 border border-[#ddb3a3]/20 flex items-center justify-center text-[#171e2b] shadow-sm transform -translate-y-2">
                <Store className="w-8 h-8" />
              </div>
              <div>
                <h3 className="font-extrabold text-lg text-[#171e2b] leading-tight">{profile.name}</h3>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xxs font-bold text-gray-400 uppercase bg-slate-100 px-2 py-0.5 rounded">
                    {profile.category} Category
                  </span>
                  <span className="text-xxs font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded uppercase">
                    {profile.status}
                  </span>
                </div>
              </div>
            </div>

            <Button className="bg-[#171e2b] text-[#ddb3a3] hover:bg-[#171e2b]/90 font-bold flex gap-2 items-center rounded-lg shadow-md accent-button">
              <Edit2 className="w-4 h-4" />
              <span>Edit Storefront Profile</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default SellerShopProfile;
