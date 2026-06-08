import { DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Loader2, Truck, MapPin, Check, Mail, Phone, ShieldCheck, AlertTriangle, PenLine } from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
import axios from "axios";
import { API_BASE_URL } from "@/lib/api";
import { getSocket } from "@/lib/socket";
import { ChatDialog } from "@/components/common/chat-panel";
import UserAvatar from "@/components/common/user-avatar";
import VerifiedBadge from "@/components/common/verified-badge";
import { RatingPanel } from "@/components/common/feedback-widgets";

// Canonical delivery lifecycle for the buyer-facing tracking bar. The
// "Awaiting confirmation" step is the new gate between physical handover
// and escrow release; "Closed" marks the post-buyer-signature history
// state where funds are out the door.
const TRACKING_STEPS = [
  { key: "processing", label: "Processing" },
  { key: "shipped", label: "Shipped" },
  { key: "in_transit", label: "In transit" },
  { key: "out_for_delivery", label: "Out for delivery" },
  { key: "awaiting_buyer_confirmation", label: "Awaiting confirmation" },
  { key: "closed", label: "Closed" },
];

function StatusTimeline({ status }) {
  // Map order/sub-order status onto the step index. "pending" sits before step 0.
  const order = [
    "pending",
    "processing",
    "shipped",
    "in_transit",
    "out_for_delivery",
    "delivered", // legacy synonym for awaiting_buyer_confirmation pre-gate
    "awaiting_buyer_confirmation",
    "closed",
    "completed",
  ];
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
            {(agent?.successRate || agent?.confirmedDeliveries) ? (
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                {/* Job-Success 100 — the rolling % over the last 50 outcomes.
                    Gold "Trusted Agent" pill unlocks once the agent has
                    enough volume (>= 10 confirmed deliveries) to make a
                    high percentage meaningful. */}
                {agent.successRate >= 95 && agent.confirmedDeliveries >= 10 ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                    <ShieldCheck className="h-3 w-3" /> Trusted Agent · {agent.successRate}%
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    {agent.successRate}% success
                  </span>
                )}
                {agent.confirmedDeliveries ? (
                  <span className="text-[10px] text-slate-500">
                    {agent.confirmedDeliveries} confirmed
                  </span>
                ) : null}
              </div>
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

/**
 * Buyer confirmation form. Visible whenever a sub-order is in
 * "awaiting_buyer_confirmation" (or the legacy "delivered" state from
 * before the gate existed). The typed signature + agreed checkbox are
 * the canonical authorization to release escrow; both are kept on the
 * sub-order for dispute evidence.
 *
 * The form is disabled (with banner) while order.disputeStatus === "open"
 * — only the admin can act then.
 */
function ConfirmReceiptCard({ orderId, subOrder, disputeStatus, onConfirmed }) {
  const [signature, setSignature] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const disabled = disputeStatus === "open" || busy;

  const submit = async () => {
    setError("");
    if (signature.trim().length < 3) {
      setError("Please type your full name to sign (minimum 3 characters).");
      return;
    }
    if (!agreed) {
      setError("Tick the confirmation box to proceed.");
      return;
    }
    setBusy(true);
    try {
      const res = await axios.post(
        `${API_BASE_URL}/api/shop/order/${orderId}/sub/${subOrder._id}/confirm`,
        { signature: signature.trim(), agreed: true, note: note.trim() },
        { withCredentials: true }
      );
      if (res.data?.success) onConfirmed?.();
    } catch (e) {
      setError(e?.response?.data?.message || "Could not confirm. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-lg border-2 border-blue-300 bg-blue-50/60 p-4">
      <div className="mb-2 flex items-center gap-2 text-sm font-bold text-blue-900">
        <PenLine className="h-4 w-4" /> Confirm receipt to release escrow
      </div>
      <p className="mb-3 text-xs text-slate-700">
        Your agent has marked this order as delivered. By signing below, you
        authorize release of the escrowed funds to the seller and the
        delivery agent. If anything is wrong, do not sign — message the
        seller or contact support to open a dispute.
      </p>
      {disputeStatus === "open" && (
        <div className="mb-3 flex items-center gap-2 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          <AlertTriangle className="h-3.5 w-3.5" /> An admin is reviewing this order. The
          confirmation is paused until the dispute resolves.
        </div>
      )}
      <input
        value={signature}
        onChange={(e) => setSignature(e.target.value)}
        placeholder="Type your full name to sign"
        disabled={disabled}
        className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-blue-500 disabled:bg-slate-100"
      />
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Optional note (visible to seller and agent)"
        disabled={disabled}
        rows={2}
        className="mt-2 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-blue-500 disabled:bg-slate-100"
      />
      <label className="mt-2 flex items-start gap-2 text-[11px] text-slate-700">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          disabled={disabled}
          className="mt-0.5"
        />
        <span>
          I confirm I received the items in good condition and authorize
          release of escrow funds to the seller and delivery agent.
        </span>
      </label>
      {error && (
        <p className="mt-2 text-[11px] font-semibold text-red-600">{error}</p>
      )}
      <button
        onClick={submit}
        disabled={disabled}
        className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60"
      >
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
        Sign &amp; release escrow
      </button>
    </div>
  );
}

/**
 * Collapsible "history" block. Renders every entry in the sub-order's
 * trackingInfo.statusHistory (including the buyer signature step and
 * any admin actions), so a closed order shows a complete provenance
 * trail when the buyer expands it.
 */
function StatusHistoryDetails({ subOrder, buyerConfirmation, adminOverride }) {
  const events = useMemo(() => {
    const list = [];
    (subOrder?.trackingInfo?.statusHistory || []).forEach((h) => {
      list.push({
        when: h.timestamp ? new Date(h.timestamp).getTime() : 0,
        label: h.status,
        note: h.note || "",
        location: h.location || "",
      });
    });
    if (buyerConfirmation?.confirmedAt) {
      list.push({
        when: new Date(buyerConfirmation.confirmedAt).getTime(),
        label: "buyer-confirmed",
        note: `Signed by "${buyerConfirmation.signature}"${buyerConfirmation.note ? ` — ${buyerConfirmation.note}` : ""}`,
      });
    }
    if (adminOverride?.at) {
      list.push({
        when: new Date(adminOverride.at).getTime(),
        label: `admin-${adminOverride.action || "action"}`,
        note: adminOverride.reason || "",
      });
    }
    return list.sort((a, b) => a.when - b.when);
  }, [subOrder, buyerConfirmation, adminOverride]);

  if (!events.length) return null;

  return (
    <details className="rounded-md border border-slate-200 bg-slate-50 p-2 text-xs">
      <summary className="cursor-pointer font-semibold text-slate-700">
        Order history ({events.length})
      </summary>
      <ol className="mt-2 grid gap-1.5 pl-3">
        {events.map((e, i) => (
          <li key={i} className="border-l border-slate-300 pl-2">
            <p className="font-mono text-[10px] text-slate-500">
              {e.when ? new Date(e.when).toLocaleString() : ""}
            </p>
            <p className="font-bold text-slate-800">{e.label}</p>
            {e.location && <p className="text-[11px] text-slate-500">at {e.location}</p>}
            {e.note && <p className="text-[11px] text-slate-600">{e.note}</p>}
          </li>
        ))}
      </ol>
    </details>
  );
}

function ShoppingOrderDetails({ orderDetails, loading = false, onRefresh }) {
  const descriptionId = useId();

  // Live tracking overlay. The seller already receives job:status broadcasts
  // via emitToAll in tracking-controller; the buyer view was the only one not
  // subscribed, so its timeline lagged until a manual refresh. Mirror those
  // updates onto the sub-order(s) belonging to this order so the bar and
  // current-location string advance in sync with the agent.
  const [liveSubOrders, setLiveSubOrders] = useState(null);
  const [liveOrderStatus, setLiveOrderStatus] = useState(null);
  // Bumped whenever the buyer confirms (or skips a rating), so child
  // panels re-fetch their prompt lists.
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    setLiveSubOrders(null);
    setLiveOrderStatus(null);
    if (!orderDetails?._id) return undefined;

    const socket = getSocket();
    const orderId = String(orderDetails._id);

    const onStatus = (payload) => {
      if (!payload?.orderRef || String(payload.orderRef) !== orderId) return;
      const subId = payload.subOrderRef ? String(payload.subOrderRef) : null;
      setLiveSubOrders((prev) => {
        const base = prev || orderDetails.subOrders || [];
        if (!subId) return base;
        return base.map((s) =>
          String(s._id) === subId
            ? {
                ...s,
                status: payload.status || s.status,
                trackingInfo: {
                  ...(s.trackingInfo || {}),
                  currentLocation: payload.location || s.trackingInfo?.currentLocation || "",
                },
              }
            : s
        );
      });
      // The new awaiting_buyer_confirmation / closed states arrive over
      // the same job:status broadcast — we just pass them through to
      // the timeline / status label.
      if (payload.status === "closed") {
        const allClosed = (orderDetails.subOrders || []).every(
          (s) =>
            String(s._id) === subId ||
            s.status === "closed" ||
            s.status === "completed" ||
            s.status === "cancelled"
        );
        if (allClosed) setLiveOrderStatus("completed");
      } else if (payload.status) {
        setLiveOrderStatus(payload.status);
      }
    };

    // When the seller's or admin's action releases escrow, the chat-only
    // event lands on the conversation room (not visible to a buyer who
    // hasn't joined it). The buyer's order-details modal triggers a
    // server-side refetch on this event instead, picking up the new
    // escrowStatus + closedAt fields.
    const onEscrow = (payload) => {
      if (!payload?.orderId || String(payload.orderId) !== orderId) return;
      onRefresh?.();
      setRefreshKey((k) => k + 1);
    };

    socket.on("job:status", onStatus);
    socket.on("escrow:released", onEscrow);
    return () => {
      socket.off("job:status", onStatus);
      socket.off("escrow:released", onEscrow);
    };
  }, [orderDetails?._id, orderDetails?.subOrders, onRefresh]);

  // After buyer signs the confirmation form, re-pull the order so the
  // status flips to "closed" + the rating panel mounts.
  const handleConfirmed = async () => {
    onRefresh?.();
    setRefreshKey((k) => k + 1);
  };

  if (loading) {
    return (
      <DialogContent
        className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto px-6 py-4"
        descriptionId={descriptionId}
      >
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
      <DialogContent
        className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto px-6 py-4"
        descriptionId={descriptionId}
      >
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
  const subOrders = liveSubOrders || orderDetails?.subOrders || [];
  const displayStatus = liveOrderStatus || orderDetails?.orderStatus || "pending";
  const liveLocation = subOrders.find((s) => s?.trackingInfo?.currentLocation)
    ?.trackingInfo?.currentLocation;

  return (
    <DialogContent
      className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto px-6 py-4"
      descriptionId={descriptionId}
    >
      <DialogHeader>
        <DialogTitle>Order Details</DialogTitle>
        <DialogDescription id={descriptionId}>
          Review your order items, payment, and current status.
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-6 pb-2">
        {orderDetails?.disputeStatus === "open" && (
          <div className="flex items-start gap-2 rounded-md border-2 border-red-300 bg-red-50 p-3 text-xs text-red-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-bold">An admin is reviewing this order.</p>
              <p className="mt-0.5">
                Escrow is frozen. Buyer confirmation is paused until the dispute resolves.
                {orderDetails?.disputeReason ? ` Reason on file: "${orderDetails.disputeReason}".` : ""}
              </p>
            </div>
          </div>
        )}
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
            <Label>{displayStatus}</Label>
          </div>
        </div>

        {/* Delivery tracking timeline */}
        <Separator />
        <div className="grid gap-3">
          <div className="text-base font-bold">Tracking</div>
          <StatusTimeline status={displayStatus} />
          {liveLocation && (
            <p className="text-xs text-slate-500">
              <MapPin className="mr-1 inline h-3 w-3 text-blue-600" />
              Live location: <span className="font-medium text-slate-700">{liveLocation}</span>
            </p>
          )}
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

        {/* Delivery: agent card + buyer confirmation gate + ratings + history */}
        {subOrders.some((s) => s.deliveryAgent || s.status === "awaiting_buyer_confirmation" || s.status === "closed") && (
          <>
            <Separator />
            <div className="grid gap-3">
              <div className="text-base font-bold">Delivery</div>
              {subOrders
                .filter((s) => s.deliveryAgent || s.status === "awaiting_buyer_confirmation" || s.status === "closed")
                .map((s) => (
                  <div key={s._id} className="grid gap-3">
                    {s.deliveryAgent && (
                      <AgentContact orderId={orderDetails._id} subOrder={s} />
                    )}
                    {(s.status === "awaiting_buyer_confirmation" || s.status === "delivered") && (
                      <ConfirmReceiptCard
                        orderId={orderDetails._id}
                        subOrder={s}
                        disputeStatus={orderDetails?.disputeStatus || "none"}
                        onConfirmed={handleConfirmed}
                      />
                    )}
                    {s.status === "closed" && (
                      <RatingPanel
                        orderId={orderDetails._id}
                        subOrderId={s._id}
                        refreshKey={refreshKey}
                      />
                    )}
                    <StatusHistoryDetails
                      subOrder={s}
                      buyerConfirmation={s.buyerConfirmation}
                      adminOverride={orderDetails?.adminOverride}
                    />
                  </div>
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
