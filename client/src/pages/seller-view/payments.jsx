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
        const value = Number(order.mySubOrder?.subTotal || 0);
        summary.total += value;

        if (order.paymentStatus === "paid") summary.paid += value;
        else summary.pending += value;

        if (order.paymentMethod === "cod") summary.cod += value;
        return summary;
      },
      { total: 0, paid: 0, pending: 0, cod: 0 }
    );
  }, [orders]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="border-b border-gray-100 pb-4">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#171e2b]">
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
                label: "Total seller value",
                value: paymentSummary.total,
                icon: WalletCards,
                className: "bg-slate-50 border-slate-200 text-slate-800",
              },
              {
                label: "Paid online",
                value: paymentSummary.paid,
                icon: CreditCard,
                className: "bg-emerald-50 border-emerald-200 text-emerald-800",
              },
              {
                label: "Payment pending",
                value: paymentSummary.pending,
                icon: DollarSign,
                className: "bg-amber-50 border-amber-200 text-amber-800",
              },
              {
                label: "COD amount",
                value: paymentSummary.cod,
                icon: ReceiptText,
                className: "bg-blue-50 border-blue-200 text-blue-800",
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
                    <p className="text-2xl font-black">{money(item.value)}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Card className="rounded-lg border-gray-200 bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-extrabold text-[#171e2b]">
                Payment Activity
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {!orders || orders.length === 0 ? (
                <div className="rounded-lg border border-dashed border-gray-300 p-10 text-center">
                  <p className="font-semibold text-gray-500">No payment activity yet.</p>
                </div>
              ) : (
                orders.map((order) => (
                  <div
                    key={order.orderId || order._id}
                    className="flex flex-col gap-3 rounded-lg border border-gray-100 p-4 md:flex-row md:items-center md:justify-between"
                  >
                    <div>
                      <p className="font-extrabold text-[#171e2b]">
                        Order #{(order.orderId || order._id || "").slice(-8).toUpperCase()}
                      </p>
                      <p className="mt-1 text-xs font-semibold text-gray-500">
                        {order.paymentMethod || "unknown method"} •{" "}
                        {order.orderDate ? new Date(order.orderDate).toLocaleDateString() : "no date"}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <Badge variant="outline">{order.paymentStatus || "pending"}</Badge>
                      <p className="text-lg font-black text-[#171e2b]">
                        {money(order.mySubOrder?.subTotal)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

export default SellerPayments;
