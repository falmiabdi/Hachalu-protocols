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

  if (isLoading && !earningsStats) {
    return (
      <div className="space-y-6 animate-fade-in p-4 md:p-8">
        <Skeleton className="h-24 w-full bg-slate-100 rounded-2xl" />
        <Skeleton className="h-64 w-full bg-slate-100 rounded-2xl" />
      </div>
    );
  }

  const values = earningsStats || {
    totalEarnings: 0,
    totalDeliveries: 0,
    history: [],
  };

  return (
    <div className="space-y-6 animate-fade-in p-4 md:p-8 text-left">
      <div className="pb-4 border-b border-gray-100">
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Earning Ledger</h1>
        <p className="text-slate-500 font-medium text-xs mt-1">Audit complete delivery transaction payouts, active balances, and agent history.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-[#ddb3a3]/10 border border-[#ddb3a3]/20 rounded-2xl shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Total Earnings Payout
            </CardTitle>
            <div className="p-2 bg-white rounded-lg shadow-sm"><DollarSign className="w-5 h-5 text-amber-700" /></div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black text-slate-900">ETB {values.totalEarnings.toLocaleString()}</div>
            <p className="text-xs text-gray-400 font-semibold mt-1">Net earnings transferred to account balance.</p>
          </CardContent>
        </Card>

        <Card className="bg-white border border-gray-100 rounded-2xl shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Job Confirmations
            </CardTitle>
            <div className="p-2 bg-slate-50 border border-slate-100 rounded-lg shadow-sm"><Landmark className="w-5 h-5 text-blue-600" /></div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black text-slate-900">{values.totalDeliveries}</div>
            <p className="text-xs text-gray-400 font-semibold mt-1">Successfully handoff-verified orders.</p>
          </CardContent>
        </Card>
      </div>

      <div className="mt-8">
        <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
          <History className="w-5 h-5 text-slate-500" />
          Recent Transactions
        </h2>
        {values.history && values.history.length > 0 ? (
          <div className="space-y-4">
            {values.history.map((tx, i) => (
              <div key={i} className="flex justify-between items-center bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                    <Receipt className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800 text-sm">{tx.itemTitle}</h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Completed: {new Date(tx.completedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-emerald-600 text-base">+ETB {tx.netPayout.toLocaleString()}</div>
                  <div className="text-[10px] text-slate-400 font-mono uppercase">Net Payout</div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-slate-50 p-6 rounded-2xl border border-dashed border-slate-200 text-center text-slate-500 text-sm">
            No completed delivery transactions found.
          </div>
        )}
      </div>
    </div>
  );
}

export default DeliveryEarnings;
