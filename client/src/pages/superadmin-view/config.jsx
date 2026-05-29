import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchPlatformConfig, updatePlatformConfig } from "@/store/superadmin/platform-slice";
import { Sliders, Save, Percent, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function SuperAdminConfig() {
  const dispatch = useDispatch();
  const { config, isLoading } = useSelector((state) => state.superadminPlatform);

  useEffect(() => {
    dispatch(fetchPlatformConfig());
  }, [dispatch]);

  const handleSave = () => {
    // Just a placeholder for save
    dispatch(updatePlatformConfig(config));
  };

  if (isLoading) {
    return <Skeleton className="h-64 bg-gray-200" />;
  }

  const values = config || {
    commissionFeePercentage: 5.5,
    escrowHoldDays: 14,
    maintenanceMode: false,
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="pb-4 border-b border-gray-100 flex flex-row justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-[#171e2b] tracking-tight">Platform Configuration</h1>
          <p className="text-gray-400 font-semibold text-xs mt-1">Control transaction percentages, escrow terms, and global variables.</p>
        </div>
        <Button onClick={handleSave} className="bg-[#171e2b] text-[#ddb3a3] hover:bg-[#171e2b]/90 font-bold flex gap-2 items-center rounded-lg shadow-md accent-button">
          <Save className="w-4 h-4" />
          <span>Save Changes</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-white border border-gray-100 rounded-2xl shadow-sm">
          <CardHeader className="border-b border-slate-50 pb-4">
            <CardTitle className="text-sm font-extrabold text-[#171e2b] flex items-center gap-2">
              <Percent className="w-5 h-5 text-gray-500" />
              <span>Fees & Splits</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <div>
              <label className="text-xs font-extrabold text-gray-500 uppercase tracking-wider block">Commission Split (%)</label>
              <input
                type="number"
                defaultValue={values.commissionFeePercentage}
                className="mt-2 w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#ddb3a3] font-bold text-[#171e2b]"
              />
              <p className="text-xxs text-gray-400 font-medium mt-1">The share percentage kept by the platform from vendor order checkout totals.</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border border-gray-100 rounded-2xl shadow-sm">
          <CardHeader className="border-b border-slate-50 pb-4">
            <CardTitle className="text-sm font-extrabold text-[#171e2b] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-gray-500" />
              <span>Escrow Security</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <div>
              <label className="text-xs font-extrabold text-gray-500 uppercase tracking-wider block">Escrow Hold Buffer (Days)</label>
              <input
                type="number"
                defaultValue={values.escrowHoldDays}
                className="mt-2 w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#ddb3a3] font-bold text-[#171e2b]"
              />
              <p className="text-xxs text-gray-400 font-medium mt-1">Number of days before a seller can claim order earnings after delivery verification.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default SuperAdminConfig;
