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

  // Derived totals for the breakdown
  const grossTotal = (values.history || []).reduce((s, t) => s + (t.grossPayout || 0), 0);
  const commissionTotal = grossTotal - (values.totalEarnings || 0);

  return (
    <div className="space-y-6 animate-fade-in p-4 md:p-8 text-left">
      <div className="pb-4 border-b border-gray-100">
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Earning Ledger</h1>
        <p className="text-slate-500 font-medium text-xs mt-1">Audit complete delivery transaction payouts, active balances, and agent history.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
        <Card className="rounded-2xl border border-blue-100 bg-blue-50/60 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Net Earnings
            </CardTitle>
            <div className="rounded-lg bg-white p-2 shadow-sm"><DollarSign className="h-5 w-5 text-blue-600" /></div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-slate-900">ETB {values.totalEarnings.toLocaleString()}</div>
            <p className="mt-1 text-[11px] font-semibold text-slate-400">Transferred to your balance.</p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border border-slate-100 bg-white shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Gross Payout
            </CardTitle>
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-2 shadow-sm"><Receipt className="h-5 w-5 text-slate-600" /></div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-slate-900">ETB {grossTotal.toLocaleString()}</div>
            <p className="mt-1 text-[11px] font-semibold text-slate-400">Before platform commission.</p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border border-amber-100 bg-amber-50/60 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Platform Commission
            </CardTitle>
            <div className="rounded-lg bg-white p-2 shadow-sm"><DollarSign className="h-5 w-5 text-amber-600" /></div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-slate-900">ETB {commissionTotal.toLocaleString()}</div>
            <p className="mt-1 text-[11px] font-semibold text-slate-400">Deducted across deliveries.</p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border border-slate-100 bg-white shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Confirmations
            </CardTitle>
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-2 shadow-sm"><Landmark className="h-5 w-5 text-blue-600" /></div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-slate-900">{values.totalDeliveries}</div>
            <p className="mt-1 text-[11px] font-semibold text-slate-400">Verified deliveries.</p>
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
                      {tx.payoutMethod && (
                        <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                          {tx.payoutMethod}
                        </span>
                      )}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-emerald-600 text-base">+ETB {(tx.netPayout || 0).toLocaleString()}</div>
                  <div className="text-[10px] text-slate-400 font-mono">
                    Gross {(tx.grossPayout || 0).toLocaleString()} − comm {((tx.grossPayout || 0) - (tx.netPayout || 0)).toLocaleString()}
                  </div>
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
