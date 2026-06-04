import { DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Loader2, Truck } from "lucide-react";
import { useEffect, useId, useState } from "react";
import axios from "axios";
import { API_BASE_URL } from "@/lib/api";
import { ChatDialog } from "@/components/common/chat-panel";
import VerifiedBadge from "@/components/common/verified-badge";

// Shows the delivery agent assigned to a sub-order + a live chat button.
function AgentContact({ orderId, subOrder }) {
  const agentId = subOrder?.deliveryAgent;
  const [agent, setAgent] = useState(null);

  useEffect(() => {
    let active = true;
    if (!agentId) return;
    axios
      .get(`${API_BASE_URL}/api/delivery/agents/${agentId}/public`, { withCredentials: true })
      .then((res) => active && setAgent(res.data?.data))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [agentId]);

  if (!agentId) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div className="flex items-center gap-3">
        <div className="rounded-full bg-blue-50 p-2 text-blue-600">
          <Truck className="h-4 w-4" />
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <p className="text-sm font-bold text-slate-800">
              {agent?.userName || "Your delivery agent"}
            </p>
            {agent?.isVerified && <VerifiedBadge size="sm" showLabel={false} />}
          </div>
          <p className="text-[11px] text-slate-500">
            {subOrder.shopName ? `${subOrder.shopName} · ` : ""}
            {agent?.vehicleType || "agent"} · status {subOrder.status}
          </p>
        </div>
      </div>
      <ChatDialog
        context={{ context: "order", orderId, subOrderId: subOrder._id }}
        label="Message agent"
      />
    </div>
  );
}

function formatAmount(value) {
  const amount = Number(value || 0);

  return amount > 1000 ? `$${amount.toFixed(2)}` : `$${amount.toFixed(2)}`;
}

function ShoppingOrderDetails({ orderDetails, loading = false }) {
  const descriptionId = useId();

  if (loading) {
    return (
      <DialogContent className="sm:max-w-[600px] p-6" descriptionId={descriptionId}>
        <DialogHeader className="sr-only">
          <DialogTitle>Order Details</DialogTitle>
          <DialogDescription id={descriptionId}>
            Loading order details.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <Loader2 className="h-8 w-8 animate-spin" />
          <p className="mt-4">Loading order details...</p>
        </div>
      </DialogContent>
    );
  }

  if (!orderDetails) {
    return (
      <DialogContent className="sm:max-w-[600px] p-6" descriptionId={descriptionId}>
        <DialogHeader className="sr-only">
          <DialogTitle>Order Details</DialogTitle>
          <DialogDescription id={descriptionId}>
            Order details were not found.
          </DialogDescription>
        </DialogHeader>
        <div className="py-8 text-center">
          <p>Order not found</p>
        </div>
      </DialogContent>
    );
  }

  const items = orderDetails?.cartItems || orderDetails?.items || [];

  return (
    <DialogContent className="sm:max-w-[600px] p-6" descriptionId={descriptionId}>
      <DialogHeader>
        <DialogTitle>Order Details</DialogTitle>
        <DialogDescription id={descriptionId}>
          Review your order items, payment, and current status.
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-6">
        <div className="grid gap-3">
          <div className="flex items-center justify-between gap-4 py-1.5">
            <p className="font-medium">Order ID</p>
            <Label className="break-all text-right">{orderDetails?._id}</Label>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <p className="font-medium">Order Date</p>
            <Label>{orderDetails?.orderDate?.split("T")[0] || "N/A"}</Label>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <p className="font-medium">Order Price</p>
            <Label>{formatAmount(orderDetails?.totalAmount)}</Label>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <p className="font-medium">Payment Method</p>
            <Label>{orderDetails?.paymentMethod || "N/A"}</Label>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <p className="font-medium">Payment Status</p>
            <Label>{orderDetails?.paymentStatus || "N/A"}</Label>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <p className="font-medium">Order Status</p>
            <Label>{orderDetails?.orderStatus || "N/A"}</Label>
          </div>
        </div>

        {/* Assigned delivery agent(s) + contact */}
        {Array.isArray(orderDetails?.subOrders) &&
          orderDetails.subOrders.some((s) => s.deliveryAgent) && (
            <>
              <Separator />
              <div className="grid gap-3">
                <div className="text-base font-bold">Delivery</div>
                {orderDetails.subOrders
                  .filter((s) => s.deliveryAgent)
                  .map((s) => (
                    <AgentContact key={s._id} orderId={orderDetails._id} subOrder={s} />
                  ))}
              </div>
            </>
          )}

        <Separator />
        <div className="grid gap-3">
          <div className="font-bold text-base">Items</div>
          <ul className="grid gap-3">
            {items.length > 0 ? (
              items.map((item) => (
                <li
                  key={item.productId || item.title || `${item.quantity}-${item.price}`}
                  className="flex items-center justify-between gap-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.title}
                        className="h-10 w-10 rounded object-cover"
                      />
                    ) : null}
                    <div className="min-w-0">
                      <p className="truncate font-medium">{item.title}</p>
                      <p className="text-xs text-gray-500">
                        {item.color || "N/A"} / {item.size || "N/A"}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-gray-600">{formatAmount(item.price)}</p>
                    <p className="font-medium">x{item.quantity}</p>
                  </div>
                </li>
              ))
            ) : (
              <p className="text-gray-500">No items in this order</p>
            )}
          </ul>
        </div>
      </div>
    </DialogContent>
  );
}

export default ShoppingOrderDetails;
