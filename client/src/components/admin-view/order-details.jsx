import { Badge } from "@/components/ui/badge";
import { DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Loader } from "@/components/ui/loader";
import { useId, useState } from "react";
import axios from "axios";
import { API_BASE_URL } from "@/lib/api";
import { AlertTriangle, ShieldAlert, ShieldCheck, Undo2 } from "lucide-react";

function formatAmount(value) {
  return `$${Number(value || 0).toFixed(2)}`;
}

/**
 * Modal that captures the required reason for an admin override and
 * posts it to the corresponding endpoint. Reused for force-release,
 * refund, and dispute open/resolve.
 */
function AdminActionModal({ title, description, requireMinReason = 10, action, onClose, onDone }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    setError("");
    if (reason.trim().length < requireMinReason) {
      setError(`Reason must be at least ${requireMinReason} characters.`);
      return;
    }
    setBusy(true);
    try {
      await action(reason.trim());
      onDone?.();
      onClose?.();
    } catch (e) {
      setError(e?.response?.data?.message || "Action failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        <p className="mt-1 text-xs text-slate-500">{description}</p>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={`Reason (required, ${requireMinReason}+ chars)`}
          rows={3}
          className="mt-3 w-full rounded-md border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-500"
        />
        {error && <p className="mt-1 text-[11px] font-semibold text-red-600">{error}</p>}
        <div className="mt-3 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            disabled={busy}
            className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={busy}
            className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {busy ? "Submitting…" : "Confirm action"}
          </button>
        </div>
      </div>
    </div>
  );
}

function AdminOrderDetails({ orderDetails, loading = false, onRefresh }) {
  const descriptionId = useId();
  const [modal, setModal] = useState(null); // { kind, subOrderId? }

  const closeModal = () => setModal(null);

  const onSuccess = () => {
    onRefresh?.();
  };

  const forceReleaseFor = (subOrderId) => (reason) =>
    axios.post(
      `${API_BASE_URL}/api/admin/orders/${orderDetails._id}/sub/${subOrderId}/force-release`,
      { reason },
      { withCredentials: true }
    );

  const refundFor = (subOrderId) => (reason) =>
    axios.post(
      `${API_BASE_URL}/api/admin/orders/${orderDetails._id}/sub/${subOrderId}/refund`,
      { reason },
      { withCredentials: true }
    );

  const disputeAction = (action) => (reason) =>
    axios.post(
      `${API_BASE_URL}/api/admin/orders/${orderDetails._id}/dispute`,
      { action, reason },
      { withCredentials: true }
    );

  if (loading) {
    return (
      <DialogContent className="sm:max-w-[600px] p-6" descriptionId={descriptionId}>
        <DialogHeader className="sr-only">
          <DialogTitle>Admin Order Details</DialogTitle>
          <DialogDescription id={descriptionId}>
            Loading order details.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <Loader className="h-8 w-8" />
          <p className="mt-4">Loading order details...</p>
        </div>
      </DialogContent>
    );
  }

  if (!orderDetails) {
    return (
      <DialogContent className="sm:max-w-[600px] p-6" descriptionId={descriptionId}>
        <DialogHeader className="sr-only">
          <DialogTitle>Admin Order Details</DialogTitle>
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
        <DialogTitle>Admin Order Details</DialogTitle>
        <DialogDescription id={descriptionId}>
          Review customer order details, payment, and fulfillment status.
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
            <Badge
              className={`py-1 px-3 text-white font-semibold ${
                orderDetails?.orderStatus === "processing"
                  ? "bg-green-500"
                  : orderDetails?.orderStatus === "rejected" ||
                      orderDetails?.orderStatus === "cancelled"
                    ? "bg-red-600"
                    : "bg-slate-800"
              }`}
            >
              {orderDetails?.orderStatus || "N/A"}
            </Badge>
          </div>
        </div>
        <Separator />
        <div className="grid gap-3">
          <div className="font-bold text-base">Escrow &amp; dispute</div>
          <div className="grid gap-1 text-xs text-slate-700">
            <p>Escrow status: <span className="font-bold">{orderDetails?.escrowStatus || "n/a"}</span></p>
            <p>Dispute status: <span className="font-bold">{orderDetails?.disputeStatus || "none"}</span></p>
            {orderDetails?.adminOverride?.action && (
              <p className="text-[11px] text-slate-500">
                Last override: <span className="font-mono">{orderDetails.adminOverride.action}</span>
                {orderDetails.adminOverride.reason ? ` — ${orderDetails.adminOverride.reason}` : ""}
              </p>
            )}
          </div>

          {/* Per-sub-order release / refund — only meaningful for
              multi-vendor orders. */}
          {Array.isArray(orderDetails?.subOrders) && orderDetails.subOrders.length > 0 && (
            <div className="grid gap-2">
              {orderDetails.subOrders.map((sub) => (
                <div
                  key={sub._id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50 p-2 text-xs"
                >
                  <span>
                    <span className="font-bold">{sub.shopName || "Sub-order"}</span> · {sub.status}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setModal({ kind: "force-release", subOrderId: sub._id })}
                      disabled={sub.status === "closed" || sub.escrowReleasedAt}
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <ShieldCheck className="h-3 w-3" /> Force release
                    </button>
                    <button
                      onClick={() => setModal({ kind: "refund", subOrderId: sub._id })}
                      disabled={sub.escrowReleasedAt}
                      className="inline-flex items-center gap-1 rounded-md bg-red-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-red-700 disabled:opacity-50"
                    >
                      <Undo2 className="h-3 w-3" /> Refund buyer
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {orderDetails?.disputeStatus !== "open" ? (
              <button
                onClick={() => setModal({ kind: "dispute-open" })}
                className="inline-flex items-center gap-1 rounded-md bg-amber-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-600"
              >
                <ShieldAlert className="h-3.5 w-3.5" /> Open dispute (freeze)
              </button>
            ) : (
              <button
                onClick={() => setModal({ kind: "dispute-resolve" })}
                className="inline-flex items-center gap-1 rounded-md bg-slate-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
              >
                <AlertTriangle className="h-3.5 w-3.5" /> Resolve dispute
              </button>
            )}
          </div>
        </div>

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
                  <span className="min-w-0 truncate text-gray-600">
                    {item.title}
                  </span>
                  <span className="shrink-0 font-medium">x{item.quantity}</span>
                </li>
              ))
            ) : (
              <p className="text-gray-500">No items in this order</p>
            )}
          </ul>
        </div>
      </div>

      {modal?.kind === "force-release" && (
        <AdminActionModal
          title="Force-release escrow"
          description="Releases funds to the seller and the assigned delivery agent without buyer confirmation. The action is permanently stamped on the order and audit-logged."
          action={forceReleaseFor(modal.subOrderId)}
          onClose={closeModal}
          onDone={onSuccess}
        />
      )}
      {modal?.kind === "refund" && (
        <AdminActionModal
          title="Refund buyer"
          description="Returns the escrowed funds to the buyer's original payment method. The delivery agent's trust score absorbs a refunded outcome."
          action={refundFor(modal.subOrderId)}
          onClose={closeModal}
          onDone={onSuccess}
        />
      )}
      {modal?.kind === "dispute-open" && (
        <AdminActionModal
          title="Open dispute"
          description="Freezes the auto-release gate and shows a banner to all parties in the order chat. Resolve later with refund or force-release."
          action={disputeAction("open")}
          onClose={closeModal}
          onDone={onSuccess}
        />
      )}
      {modal?.kind === "dispute-resolve" && (
        <AdminActionModal
          title="Resolve dispute"
          description="Unfreezes the order. Usually followed by either a refund or a force-release."
          action={disputeAction("resolve")}
          onClose={closeModal}
          onDone={onSuccess}
        />
      )}
    </DialogContent>
  );
}

export default AdminOrderDetails;
