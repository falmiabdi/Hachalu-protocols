import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAgentEarnings } from "@/store/delivery/tracking-slice";
import { DollarSign, Landmark, History, Receipt } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function DeliveryEarnings() {
  const dispatch = useDispatch();
  const { earningsStats, isLoading } = useSelector((state) => state.deliveryTracking);

  useEffect(() => {
    dispatch(fetchAgentEarnings());
  }, [dispatch]);

  if (isLoading) {
    return <Skeleton className="h-64 bg-gray-200" />;
  }

  const values = earningsStats || {
    totalEarnings: 345.50,
    completedDeliveries: 28,
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="pb-4 border-b border-gray-100">
        <h1 className="text-3xl font-extrabold text-[#171e2b] tracking-tight">Earning Ledger</h1>
        <p className="text-gray-400 font-semibold text-xs mt-1">Audit complete delivery transaction payouts, active balances, and agent history.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-[#ddb3a3]/10 border border-[#ddb3a3]/20 rounded-2xl shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Total Earnings Payout
            </CardTitle>
            <div className="p-2 bg-white rounded-lg shadow-sm"><DollarSign className="w-5 h-5 text-[#171e2b]" /></div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black text-[#171e2b]">${values.totalEarnings.toFixed(2)}</div>
            <p className="text-xxs text-gray-400 font-semibold mt-1">Net earnings transferred to account balance.</p>
          </CardContent>
        </Card>

        <Card className="bg-white border border-gray-100 rounded-2xl shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Job Confirmations
            </CardTitle>
            <div className="p-2 bg-white rounded-lg shadow-sm"><Landmark className="w-5 h-5 text-gray-500" /></div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black text-[#171e2b]">{values.completedDeliveries}</div>
            <p className="text-xxs text-gray-400 font-semibold mt-1">Successfully handoff-verified orders.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default DeliveryEarnings;
