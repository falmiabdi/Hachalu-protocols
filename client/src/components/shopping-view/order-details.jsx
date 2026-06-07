import { DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Loader2, Truck, MapPin, Check, Mail, Phone } from "lucide-react";
import { useEffect, useId, useState } from "react";
import axios from "axios";
import { API_BASE_URL } from "@/lib/api";
import { ChatDialog } from "@/components/common/chat-panel";
import UserAvatar from "@/components/common/user-avatar";
import VerifiedBadge from "@/components/common/verified-badge";

// Canonical delivery lifecycle for the buyer-facing tracking bar.
const TRACKING_STEPS = [
  { key: "processing", label: "Processing" },
  { key: "shipped", label: "Shipped" },
  { key: "in_transit", label: "In transit" },
  { key: "out_for_delivery", label: "Out for delivery" },
  { key: "delivered", label: "Delivered" },
];

function StatusTimeline({ status }) {
  // Map order/sub-order status onto the step index. "pending" sits before step 0.
  const order = ["pending", "processing", "shipped", "in_transit", "out_for_delivery", "delivered", "completed"];
  const currentIdx = order.indexOf(status);
  return (
    <div className="flex items-center justify-between">
      {TRACKING_STEPS.map((step, i) => {
        const stepOrderIdx = order.indexOf(step.key);
        const done = currentIdx >= stepOrderIdx && currentIdx !== -1;
        const active = currentIdx === stepOrderIdx;
        return (
          <div key={step.key} className="flex flex-1 flex-col items-center text-center">
            <div className="flex w-full items-center">
              <div className={`h-0.5 flex-1 ${i === 0 ? "bg-transparent" : done ? "bg-blue-500" : "bg-slate-200"}`} />
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                  done ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-400"
                } ${active ? "ring-2 ring-blue-300" : ""}`}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </div>
              <div className={`h-0.5 flex-1 ${i === TRACKING_STEPS.length - 1 ? "bg-transparent" : currentIdx > stepOrderIdx ? "bg-blue-500" : "bg-slate-200"}`} />
            </div>
            <span className={`mt-1 text-[10px] font-semibold ${done ? "text-blue-700" : "text-slate-400"}`}>
              {step.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// Shows the delivery agent assigned to a sub-order + a live chat button.
// Now surfaces the agent's phone + email alongside the in-app chat so the
// buyer has multiple channels the moment the contract is signed and the
// agent-handoff card lands in their order conversation.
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
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <UserAvatar
            src={agent?.profilePhoto}
            name={agent?.userName || "Agent"}
            verified={!!agent?.isVerified}
            size="md"
          />
          <div>
            <div className="flex items-center gap-1.5">
              <p className="text-sm font-bold text-slate-800">
                {agent?.userName || "Your delivery agent"}
              </p>
              {agent?.isVerified && <VerifiedBadge size="sm" showLabel={false} />}
            </div>
            <p className="text-[11px] text-slate-500">
              {subOrder.shopName ? `${subOrder.shopName} · ` : ""}
              <Truck className="inline h-3 w-3" /> {agent?.vehicleType || "agent"} · status {subOrder.status}
            </p>
            {agent?.licenseNumber ? (
              <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                License {agent.licenseNumber}
              </p>
            ) : null}
          </div>
        </div>
        <ChatDialog
          context={{ context: "order", orderId, subOrderId: subOrder._id }}
          label="Message agent"
        />
      </div>

      {(agent?.phone || agent?.email) && (
        <div className="mt-3 grid gap-1.5 border-t border-slate-200 pt-2 text-xs font-medium text-slate-700">
          {agent?.phone ? (
            <a href={`tel:${agent.phone}`} className="flex items-center gap-2 hover:text-blue-700">
              <Phone className="h-3.5 w-3.5 text-blue-600" /> {agent.phone}
            </a>
          ) : null}
          {agent?.email ? (
            <a href={`mailto:${agent.email}`} className="flex items-center gap-2 truncate hover:text-blue-700">
              <Mail className="h-3.5 w-3.5 text-blue-600" /> {agent.email}
            </a>
          ) : null}
        </div>
      )}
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

        {/* Delivery tracking timeline */}
        <Separator />
        <div className="grid gap-3">
          <div className="text-base font-bold">Tracking</div>
          <StatusTimeline status={orderDetails?.orderStatus || "pending"} />
        </div>

        {/* Destination address */}
        {orderDetails?.addressInfo && (
          <>
            <Separator />
            <div className="grid gap-2">
              <div className="text-base font-bold">Delivery Address</div>
              <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                <div className="text-slate-700">
                  <p className="font-semibold">
                    {orderDetails.addressInfo.address}
                    {orderDetails.addressInfo.city ? `, ${orderDetails.addressInfo.city}` : ""}
                  </p>
                  {orderDetails.addressInfo.pincode && (
                    <p className="text-xs text-slate-500">Pincode: {orderDetails.addressInfo.pincode}</p>
                  )}
                  {orderDetails.addressInfo.phone && (
                    <p className="text-xs text-slate-500">Phone: {orderDetails.addressInfo.phone}</p>
                  )}
                  {orderDetails.addressInfo.notes && (
                    <p className="mt-1 text-xs italic text-slate-500">“{orderDetails.addressInfo.notes}”</p>
                  )}
                </div>
              </div>
            </div>
          </>
        )}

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
