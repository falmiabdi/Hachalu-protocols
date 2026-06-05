import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchSellerOrders, updateSubOrderStatus } from "@/store/seller/shop-slice";
import {
  Calendar,
  DollarSign,
  Eye,
  MapPin,
  Package,
  ReceiptText,
  Truck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/use-toast";
import { ChatDialog } from "@/components/common/chat-panel";
import { Phone, StickyNote } from "lucide-react";

const money = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(value || 0));

const statusStyles = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  processing: "bg-blue-50 text-blue-700 border-blue-200",
  shipped: "bg-indigo-50 text-indigo-700 border-indigo-200",
  in_transit: "bg-purple-50 text-purple-700 border-purple-200",
  delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
  completed: "bg-slate-50 text-slate-700 border-slate-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
};

function getOrderId(order) {
  return order.orderId || order._id || "";
}

function getSubOrder(order) {
  return order.mySubOrder || {};
}

function SellerOrders() {
  const dispatch = useDispatch();
  const { orders, isLoading } = useSelector((state) => state.sellerShop);
  const { toast } = useToast();
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    dispatch(fetchSellerOrders());
  }, [dispatch]);

  const totals = useMemo(() => {
    return (orders || []).reduce(
      (acc, order) => {
        const subOrder = getSubOrder(order);
        acc.revenue += Number(subOrder.subTotal || 0);
        acc.items += Array.isArray(subOrder.items) ? subOrder.items.length : 0;
        return acc;
      },
      { revenue: 0, items: 0 }
    );
  }, [orders]);

  const handleStatusUpdate = (order, status) => {
    const orderId = getOrderId(order);
    const subOrderId = getSubOrder(order)._id;

    if (!orderId || !subOrderId) {
      toast({
        title: "Cannot update order",
        description: "Missing order reference from the server.",
        variant: "destructive",
      });
      return;
    }

    dispatch(updateSubOrderStatus({ orderId, subOrderId, status })).then((data) => {
      if (data?.payload?.success) {
        toast({ title: `Order marked ${status}` });
        dispatch(fetchSellerOrders());
        setSelectedOrder(null);
      } else {
        toast({
          title: "Status update failed",
          description: data?.payload?.message || "Please try again.",
          variant: "destructive",
        });
      }
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-3 border-b border-gray-100 pb-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#0f172a]">
            Customer Orders
          </h1>
          <p className="mt-1 text-xs font-semibold text-gray-400">
            Review seller sub-orders, prepare fulfillment, and update shipment status.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 text-right">
          <div className="rounded-lg border border-emerald-100 bg-emerald-50 px-4 py-2">
            <p className="text-xs font-black uppercase text-emerald-700">Order value</p>
            <p className="font-black text-emerald-900">{money(totals.revenue)}</p>
          </div>
          <div className="rounded-lg border border-blue-100 bg-blue-50 px-4 py-2">
            <p className="text-xs font-black uppercase text-blue-700">Line items</p>
            <p className="font-black text-blue-900">{totals.items}</p>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-24 bg-gray-200" />
          <Skeleton className="h-24 bg-gray-200" />
        </div>
      ) : !orders || orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed bg-white p-16 shadow-sm">
          <div className="mb-4 rounded-full bg-blue-50 p-4 text-blue-600">
            <ReceiptText className="h-12 w-12" />
          </div>
          <h2 className="text-lg font-bold text-[#0f172a]">No Orders Placed</h2>
          <p className="mt-1 max-w-sm text-center text-sm font-medium text-gray-400">
            Customer purchases from your shop will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const orderId = getOrderId(order);
            const subOrder = getSubOrder(order);
            const status = subOrder.status || "pending";

            return (
              <Card
                key={orderId}
                className="overflow-hidden rounded-lg border border-gray-100 bg-white shadow-sm transition-all hover:shadow-md"
              >
                <CardContent className="flex flex-col gap-5 p-5 md:flex-row md:items-center md:justify-between">
                  <div className="flex items-start gap-4">
                    <div className="rounded-lg bg-[#0f172a]/5 p-3 text-[#0f172a]">
                      <Package className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold text-[#0f172a]">
                          Order #{orderId.slice(-8).toUpperCase()}
                        </span>
                        <Badge
                          variant="outline"
                          className={statusStyles[status] || statusStyles.pending}
                        >
                          {status}
                        </Badge>
                        <Badge variant="outline">{order.paymentStatus || "payment pending"}</Badge>
                        {order.payerId ? (
                          <Badge variant="outline">Payer {order.payerId}</Badge>
                        ) : null}
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-gray-500">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {order.orderDate ? new Date(order.orderDate).toLocaleDateString() : "No date"}
                        </span>
                        <span className="flex items-center gap-1">
                          <DollarSign className="h-3.5 w-3.5" />
                          Seller total: {money(subOrder.subTotal)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Truck className="h-3.5 w-3.5" />
                          {order.paymentMethod || "payment method unknown"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {status === "pending" ? (
                      <Button size="sm" onClick={() => handleStatusUpdate(order, "processing")}>
                        Start Processing
                      </Button>
                    ) : null}
                    {status === "processing" ? (
                      <Button size="sm" onClick={() => handleStatusUpdate(order, "shipped")}>
                        Mark Shipped
                      </Button>
                    ) : null}
                    {["pending", "processing"].includes(status) ? (
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-red-200 text-red-700 hover:bg-red-50"
                        onClick={() => handleStatusUpdate(order, "cancelled")}
                      >
                        Cancel
                      </Button>
                    ) : null}
                    <Button size="sm" variant="outline" onClick={() => setSelectedOrder(order)}>
                      <Eye className="mr-1 h-4 w-4" />
                      Details
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Sheet open={Boolean(selectedOrder)} onOpenChange={(open) => !open && setSelectedOrder(null)}>
        <SheetContent side="right" className="w-[420px] overflow-y-auto sm:w-[620px]">
          {selectedOrder ? (
            <>
              <SheetHeader>
                <SheetTitle>Order #{getOrderId(selectedOrder).slice(-8).toUpperCase()}</SheetTitle>
                <SheetDescription>
                  Seller sub-order details and buyer delivery information.
                </SheetDescription>
              </SheetHeader>
              <div className="mt-6 space-y-5">
                {/* Buyer contact + direct chat */}
                <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-black uppercase text-blue-700">Buyer contact</p>
                    <ChatDialog
                      context={{
                        context: "order",
                        orderId: getOrderId(selectedOrder),
                        subOrderId: getSubOrder(selectedOrder)._id,
                      }}
                      label="Contact buyer"
                    />
                  </div>
                  <div className="mt-2 grid gap-1.5 text-sm font-semibold text-[#0f172a]">
                    {selectedOrder.addressInfo?.phone && (
                      <p className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-blue-600" />
                        {selectedOrder.addressInfo.phone}
                      </p>
                    )}
                    {selectedOrder.addressInfo?.notes && (
                      <p className="flex items-start gap-2 text-gray-600">
                        <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                        {selectedOrder.addressInfo.notes}
                      </p>
                    )}
                    {!selectedOrder.addressInfo?.phone && !selectedOrder.addressInfo?.notes && (
                      <p className="text-gray-500">Use chat to reach the buyer.</p>
                    )}
                  </div>
                </div>

                <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                  <p className="text-xs font-black uppercase text-gray-500">Payment & payout</p>
                  <div className="mt-2 grid gap-2 text-sm font-semibold text-[#0f172a]">
                    <p>Method: {selectedOrder.paymentMethod || "N/A"}</p>
                    <p>Status: {selectedOrder.paymentStatus || "N/A"}</p>
                    <p>Total paid: {money(selectedOrder.totalAmount)}</p>
                    {(() => {
                      const sub = getSubOrder(selectedOrder);
                      const gross = Number(sub.subTotal || 0);
                      const feePct = Number(selectedOrder.platformFeePercent || 5);
                      const commission =
                        sub.commission != null ? Number(sub.commission) : Math.round((gross * feePct) / 100);
                      const net = sub.netPayout != null ? Number(sub.netPayout) : gross - commission;
                      return (
                        <div className="mt-1 rounded-md bg-white p-3 text-xs">
                          <div className="flex justify-between"><span className="text-gray-500">Gross</span><span className="font-bold">{money(gross)}</span></div>
                          <div className="flex justify-between"><span className="text-gray-500">Commission ({feePct}%)</span><span className="font-bold text-amber-700">− {money(commission)}</span></div>
                          <div className="mt-1 flex justify-between border-t pt-1"><span className="font-bold text-gray-700">Net payout</span><span className="font-black text-blue-700">{money(net)}</span></div>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                  <p className="text-xs font-black uppercase text-gray-500">Delivery address</p>
                  <p className="mt-2 flex items-start gap-2 text-sm font-semibold text-[#0f172a]">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gray-500" />
                    <span>
                      {selectedOrder.addressInfo?.address || "No address provided"}
                      {selectedOrder.addressInfo?.city ? `, ${selectedOrder.addressInfo.city}` : ""}
                      {selectedOrder.addressInfo?.pincode ? ` · ${selectedOrder.addressInfo.pincode}` : ""}
                    </span>
                  </p>
                </div>

                <div className="space-y-3">
                  <p className="text-xs font-black uppercase text-gray-500">Items</p>
                  {(getSubOrder(selectedOrder).items || []).map((item, index) => (
                    <div
                      key={`${item.productId || item.title}-${index}`}
                      className="rounded-lg border border-gray-200 bg-white p-4"
                    >
                      <p className="font-bold text-[#0f172a]">{item.title || "Product"}</p>
                      <p className="mt-1 text-sm font-semibold text-gray-500">
                        Qty {item.quantity || 1} x {money(item.price)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}

export default SellerOrders;
