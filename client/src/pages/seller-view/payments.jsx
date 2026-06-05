import { useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchSellerOrders } from "@/store/seller/shop-slice";
import { CreditCard, DollarSign, ReceiptText, WalletCards } from "lucide-react";

const money = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(value || 0));

function SellerPayments() {
  const dispatch = useDispatch();
  const { orders, isLoading } = useSelector((state) => state.sellerShop);

  useEffect(() => {
    dispatch(fetchSellerOrders());
  }, [dispatch]);

  const paymentSummary = useMemo(() => {
    return (orders || []).reduce(
      (summary, order) => {
        const sub = order.mySubOrder || {};
        const value = Number(sub.subTotal || 0);
        // Prefer the commission recorded at payment time; else derive from
        // the parent order's platformFeePercent (default 5%).
        const feePct = Number(order.platformFeePercent || 5);
        const commission =
          sub.commission != null
            ? Number(sub.commission)
            : Math.round((value * feePct) / 100);
        const net = sub.netPayout != null ? Number(sub.netPayout) : value - commission;

        summary.total += value;
        summary.commission += commission;
        summary.net += net;

        if (order.paymentStatus === "paid") summary.paid += value;
        else summary.pending += value;

        if (order.paymentMethod === "cod") summary.cod += value;
        return summary;
      },
      { total: 0, commission: 0, net: 0, paid: 0, pending: 0, cod: 0 }
    );
  }, [orders]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="border-b border-gray-100 pb-4">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#0f172a]">
          Payment Management
        </h1>
        <p className="mt-1 text-xs font-semibold text-gray-400">
          Track seller order value, payment status, COD exposure, and payout-ready activity.
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <Skeleton className="h-32 bg-gray-200" />
          <Skeleton className="h-32 bg-gray-200" />
          <Skeleton className="h-32 bg-gray-200" />
          <Skeleton className="h-32 bg-gray-200" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            {[
              {
                label: "Gross seller value",
                value: paymentSummary.total,
                icon: WalletCards,
                className: "bg-slate-50 border-slate-200 text-slate-800",
              },
              {
                label: "Platform commission",
                value: paymentSummary.commission,
                icon: ReceiptText,
                className: "bg-amber-50 border-amber-200 text-amber-800",
                negative: true,
              },
              {
                label: "Net payout",
                value: paymentSummary.net,
                icon: DollarSign,
                className: "bg-blue-50 border-blue-200 text-blue-800",
              },
              {
                label: "Paid / pending",
                value: paymentSummary.paid,
                sub: paymentSummary.pending,
                icon: CreditCard,
                className: "bg-emerald-50 border-emerald-200 text-emerald-800",
                split: true,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.label} className={`${item.className} rounded-lg`}>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-xs font-black uppercase">{item.label}</CardTitle>
                    <Icon className="h-5 w-5" />
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-black">
                      {item.negative && item.value > 0 ? "− " : ""}
                      {money(item.value)}
                    </p>
                    {item.split && (
                      <p className="mt-1 text-[11px] font-bold uppercase opacity-70">
                        {money(item.sub)} pending
                      </p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Card className="rounded-lg border-gray-200 bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-extrabold text-[#0f172a]">
                Payment Activity
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {!orders || orders.length === 0 ? (
                <div className="rounded-lg border border-dashed border-gray-300 p-10 text-center">
                  <p className="font-semibold text-gray-500">No payment activity yet.</p>
                </div>
              ) : (
                orders.map((order) => {
                  const sub = order.mySubOrder || {};
                  const gross = Number(sub.subTotal || 0);
                  const feePct = Number(order.platformFeePercent || 5);
                  const commission =
                    sub.commission != null
                      ? Number(sub.commission)
                      : Math.round((gross * feePct) / 100);
                  const net = sub.netPayout != null ? Number(sub.netPayout) : gross - commission;
                  return (
                  <div
                    key={order.orderId || order._id}
                    className="flex flex-col gap-3 rounded-lg border border-gray-100 p-4 md:flex-row md:items-center md:justify-between"
                  >
                    <div>
                      <p className="font-extrabold text-[#0f172a]">
                        Order #{(order.orderId || order._id || "").slice(-8).toUpperCase()}
                      </p>
                      <p className="mt-1 text-xs font-semibold text-gray-500">
                        {order.paymentMethod || "unknown method"} •{" "}
                        {order.orderDate ? new Date(order.orderDate).toLocaleDateString() : "no date"}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-4">
                      <Badge variant="outline">{order.paymentStatus || "pending"}</Badge>
                      <div className="text-right">
                        <p className="text-lg font-black text-blue-700">{money(net)}</p>
                        <p className="text-[11px] font-semibold text-slate-400">
                          gross {money(gross)} − comm {money(commission)} ({feePct}%)
                        </p>
                      </div>
                    </div>
                  </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

export default SellerPayments;
