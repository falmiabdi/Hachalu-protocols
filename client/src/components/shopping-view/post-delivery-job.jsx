import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { createDeliveryJob } from "@/store/delivery/tracking-slice";
import { fetchDispatchableOrders } from "@/store/seller/shop-slice";
import { useToast } from "@/components/ui/use-toast";
import {
  Loader2,
  CheckCircle,
  Shield,
  ArrowLeft,
  Package,
  Phone,
  MapPin,
  ImageOff,
  Inbox,
} from "lucide-react";

/* Money formatter — keeps the picker / form using the same currency
   format that's shown on the seller's orders page. */
const money = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(value || 0));

/* Infer an itemType for the dispatch form from the product mix. The
   form needs ONE category for the dropdown, so we pick the type that
   covers the highest-priced item — it usually drives packing rules. */
function inferItemType(items = []) {
  if (!items.length) return "general";
  const lookup = [
    { keys: ["pottery", "ceramic", "clay", "mug", "vase"], type: "pottery" },
    { keys: ["textile", "scarf", "fabric", "cotton", "wool"], type: "textiles" },
    { keys: ["coffee", "bean", "espresso"], type: "coffee" },
    { keys: ["wood", "timber", "carving"], type: "woodwork" },
    { keys: ["leather", "hide"], type: "leather" },
  ];
  const sorted = [...items].sort(
    (a, b) => (b.price || 0) * (b.quantity || 1) - (a.price || 0) * (a.quantity || 1)
  );
  for (const item of sorted) {
    const hay = `${item.title || ""}`.toLowerCase();
    for (const cat of lookup) {
      if (cat.keys.some((k) => hay.includes(k))) return cat.type;
    }
  }
  return "general";
}

/* Build a packing-description default the seller can edit. Lists every
   line item with qty so the agent sees what's actually inside the
   parcel without expanding the card. */
function describeItems(items = []) {
  if (!items.length) return "";
  const lines = items.map(
    (it) => `• ${it.quantity || 1} × ${it.title || "Item"}`
  );
  return `Order contents:\n${lines.join("\n")}`;
}

/* Format the buyer's address as a single "destination" line for the
   dispatch form. */
function formatDestination(addressInfo = {}) {
  return [addressInfo.address, addressInfo.city, addressInfo.pincode]
    .filter(Boolean)
    .join(", ");
}

/**
 * PostDeliveryJob — two-mode component.
 *
 * Mode A (picker): when the seller clicks "Post Dispatch" we open
 * straight into a grid of their dispatchable orders. Each card shows
 * product images, buyer, route and totals. Clicking a card moves to
 * Mode B with everything pre-filled.
 *
 * Mode B (form): only the bits the order can't supply remain editable
 * — payout, transit days, agent liability %, contingency plan, payment
 * method. The rest is shown read-only so the seller can verify it but
 * never has to re-type or re-upload anything.
 */
export default function PostDeliveryJob({ onClose, onSuccess }) {
  const dispatch = useDispatch();
  const { toast } = useToast();
  const { dispatchableOrders, dispatchableMeta } = useSelector((s) => s.sellerShop);
  const [pickerLoading, setPickerLoading] = useState(true);

  // Selected order from the picker. null => stay in picker view.
  const [selected, setSelected] = useState(null);

  // Editable form fields (only what the order can't supply).
  const [durationDays, setDurationDays] = useState(7);
  const [distanceKm, setDistanceKm] = useState(0);
  const [payout, setPayout] = useState(0);
  const [agentLiabilityPercent, setAgentLiabilityPercent] = useState(50);
  const [unreachableReceiverPlan, setUnreachableReceiverPlan] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("chapa");
  const [itemType, setItemType] = useState("general");
  const [itemDescription, setItemDescription] = useState("");
  // Cargo title the courier sees on the marketplace card. Seeded from
  // the order's first product so it's meaningful by default ("Coffee
  // Sample Pack — 1 item") instead of a bare order id, but fully
  // editable — the seller often wants to tighten the language for the
  // public listing (e.g. add fragility hints).
  const [itemTitle, setItemTitle] = useState("");
  const [postingLoading, setPostingLoading] = useState(false);

  // Fetch the picker rows whenever the component mounts.
  useEffect(() => {
    setPickerLoading(true);
    dispatch(fetchDispatchableOrders()).finally(() => setPickerLoading(false));
  }, [dispatch]);

  /* Derived fields shown in the form's read-only "from order" panel. */
  const orderSummary = useMemo(() => {
    if (!selected) return null;
    const items = selected.items || [];
    // Default title: lead product name + item count, falling back to
    // the order id stub if no product title is present. The seller
    // can still edit `itemTitle` freely.
    const leadTitle = items.find((i) => i.title)?.title || "";
    const fallbackTitle = `Order #${String(selected.orderId).slice(-8).toUpperCase()}`;
    const suggestedTitle = leadTitle
      ? items.length > 1
        ? `${leadTitle} + ${items.length - 1} more · ${selected.itemCount} item${
            selected.itemCount === 1 ? "" : "s"
          }`
        : `${leadTitle} (${selected.itemCount} item${
            selected.itemCount === 1 ? "" : "s"
          })`
      : `${fallbackTitle} · ${selected.itemCount} item${
          selected.itemCount === 1 ? "" : "s"
        }`;
    return {
      suggestedTitle,
      orderRef: fallbackTitle,
      pickup: selected.pickup?.address || selected.pickup?.city || "",
      pickupCity: selected.pickup?.city || "",
      destination: formatDestination(selected.addressInfo),
      destinationCity: selected.addressInfo?.city || "",
      buyer: selected.buyer,
      items,
      images: items.map((i) => i.image).filter(Boolean),
      grossValue: selected.grossValue,
    };
  }, [selected]);

  /* When the seller picks an order, prime every form default in one
     pass so they can submit immediately if happy with the suggested
     values. itemType + description are seeded from the order; payout
     defaults to ~10% of the gross order value (sensible courier fee). */
  const pickOrder = (order) => {
    setSelected(order);
    setItemType(inferItemType(order.items));
    setItemDescription(describeItems(order.items));
    setPayout(Math.max(50, Math.round((order.grossValue || 0) * 0.1)));
    setDistanceKm(0);
    setDurationDays(order.itemCount > 5 ? 3 : 2);
    setAgentLiabilityPercent(50);
    setUnreachableReceiverPlan(
      `Call buyer ${order.buyer?.userName || ""} on ${
        order.addressInfo?.phone || "the registered number"
      }. If unreachable for 24h, return parcel to the shop.`
    );
    setPaymentMethod("chapa");
    // Seed the editable title with the lead product so the seller sees
    // something meaningful instead of an order id — they can refine it.
    const leadTitle = (order.items || []).find((i) => i.title)?.title || "";
    if (leadTitle) {
      setItemTitle(
        order.items.length > 1
          ? `${leadTitle} + ${order.items.length - 1} more`
          : leadTitle
      );
    } else {
      setItemTitle(
        `Order #${String(order.orderId).slice(-8).toUpperCase()} · ${
          order.itemCount
        } item${order.itemCount === 1 ? "" : "s"}`
      );
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selected || !orderSummary) {
      toast({ title: "Please select an order to dispatch", variant: "destructive" });
      return;
    }
    const finalTitle = (itemTitle || orderSummary.suggestedTitle || "").trim();
    if (!finalTitle) {
      toast({ title: "Give this dispatch a title", variant: "destructive" });
      return;
    }

    setPostingLoading(true);
    try {
      const response = await dispatch(
        createDeliveryJob({
          // Linkage — backend uses these to verify ownership + snapshot images.
          orderId: selected.orderId,
          subOrderId: selected.subOrderId,
          // Autofilled-from-order fields.
          itemTitle: finalTitle,
          itemType,
          itemDescription,
          pickupLocation: {
            address: orderSummary.pickup,
            city: orderSummary.pickupCity,
          },
          deliveryLocation: {
            address: orderSummary.destination,
            city: orderSummary.destinationCity,
          },
          // Seller-edited fields.
          distanceKm: Number(distanceKm) || 0,
          payout: Number(payout) || 0,
          estimatedDays: durationDays,
          agentLiabilityPercent,
          unreachableReceiverPlan,
          paymentMethod,
        })
      ).unwrap();

      if (response?.success) {
        toast({ title: "Dispatch posted! Couriers will see it now." });
        if (onSuccess) onSuccess();
      }
    } catch (err) {
      toast({
        title: "Failed to post job",
        variant: "destructive",
        description: err?.message || "Please try again.",
      });
    } finally {
      setPostingLoading(false);
    }
  };

  /* ─── Picker view ─────────────────────────────────────────── */
  if (!selected) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6 md:p-8 shadow-sm text-left">
        <div className="flex justify-between items-start pb-4 border-b border-slate-150 mb-6 gap-4">
          <div>
            <h2 className="font-sans font-bold text-xl text-slate-800">
              Pick an order to dispatch
            </h2>
            <p className="text-xs text-slate-500 mt-1 max-w-md">
              We'll auto-fill the dispatch form from the order — products,
              images, pickup and delivery — so you only set the payout
              and contract terms.
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-900 text-xs font-semibold transition bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5"
          >
            Cancel
          </button>
        </div>

        {pickerLoading ? (
          <div className="flex items-center justify-center py-16 text-slate-400">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span className="ml-2 text-xs font-bold uppercase tracking-wider">
              Loading your dispatchable orders…
            </span>
          </div>
        ) : !dispatchableOrders?.length ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="rounded-full bg-slate-100 p-3 text-slate-400">
              <Inbox className="h-6 w-6" />
            </div>
            {/* If the seller HAS matching orders but every one is already
                on an active dispatch or has an agent, tell them so —
                otherwise they'll think the page is broken. */}
            {dispatchableMeta?.matchedOrderCount > 0 ? (
              <>
                <p className="mt-4 text-sm font-bold text-slate-700">
                  All {dispatchableMeta.matchedOrderCount} of your active orders
                  are already on a dispatch
                </p>
                <p className="mt-1 max-w-sm text-xs text-slate-500">
                  {dispatchableMeta.skippedHasJob > 0 && (
                    <>
                      {dispatchableMeta.skippedHasJob} already have a courier
                      job posted.{" "}
                    </>
                  )}
                  {dispatchableMeta.skippedHasAgent > 0 && (
                    <>
                      {dispatchableMeta.skippedHasAgent} already have a delivery
                      agent assigned.
                    </>
                  )}
                </p>
              </>
            ) : (
              <>
                <p className="mt-4 text-sm font-bold text-slate-700">
                  No orders waiting for a courier
                </p>
                <p className="mt-1 max-w-sm text-xs text-slate-500">
                  Orders show up here as soon as a buyer places one on your
                  shop. If you expect an order to be here, check{" "}
                  <span className="font-bold">Orders → status</span> — only
                  delivered / completed / cancelled orders are hidden.
                </p>
              </>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {dispatchableOrders.map((order) => {
              const firstImage = order.items?.find((i) => i.image)?.image;
              return (
                <button
                  key={order.subOrderId}
                  type="button"
                  onClick={() => pickOrder(order)}
                  className="group flex flex-col rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-blue-500 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <div className="flex items-start gap-3">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                      {firstImage ? (
                        <img
                          src={firstImage}
                          alt={order.items?.[0]?.title || "Item"}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-300">
                          <ImageOff className="h-5 w-5" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase text-blue-600 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded">
                          {order.status}
                        </span>
                        <span className="truncate text-[10px] font-mono text-slate-400">
                          #{String(order.orderId).slice(-8).toUpperCase()}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-sm font-extrabold text-slate-800">
                        {order.itemCount} item{order.itemCount === 1 ? "" : "s"} ·{" "}
                        {money(order.grossValue)}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        To <span className="font-semibold text-slate-700">{order.buyer?.userName || "Buyer"}</span>
                        {order.addressInfo?.city ? ` · ${order.addressInfo.city}` : ""}
                      </p>
                    </div>
                  </div>

                  {/* Thumbnail strip — extra images, if any */}
                  {order.items?.length > 1 && (
                    <div className="mt-3 flex gap-1">
                      {order.items.slice(0, 5).map((it, idx) => (
                        <div
                          key={`${it.productId}-${idx}`}
                          className="h-9 w-9 overflow-hidden rounded border border-slate-150 bg-slate-50"
                        >
                          {it.image ? (
                            <img src={it.image} alt={it.title} className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-slate-300">
                              <Package className="h-3.5 w-3.5" />
                            </div>
                          )}
                        </div>
                      ))}
                      {order.items.length > 5 && (
                        <div className="flex h-9 w-9 items-center justify-center rounded border border-slate-150 bg-slate-50 text-[10px] font-bold text-slate-500">
                          +{order.items.length - 5}
                        </div>
                      )}
                    </div>
                  )}

                  <p className="mt-3 text-[10px] font-bold uppercase tracking-wider text-blue-600 opacity-0 transition group-hover:opacity-100">
                    Click to autofill dispatch →
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  /* ─── Form view (after picking) ───────────────────────────── */
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 md:p-8 shadow-sm text-left">
      <div className="flex justify-between items-start pb-4 border-b border-slate-150 mb-6 gap-4">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            title="Pick a different order"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h2 className="font-sans font-bold text-xl text-slate-800">
              Post Dispatch · {orderSummary.orderRef}
            </h2>
            <p className="text-xs text-slate-500">
              Auto-filled from the order. Set the title + payout & terms below, then publish.
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="text-slate-400 hover:text-slate-900 text-xs font-semibold transition bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5"
        >
          Cancel
        </button>
      </div>

      {/* ── Read-only "from order" panel ─────────────────────── */}
      <div className="mb-6 rounded-xl border border-blue-100 bg-blue-50/40 p-4">
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
            From the order — no re-entry needed
          </p>
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="text-[11px] font-bold text-blue-600 hover:underline"
          >
            Change order
          </button>
        </div>

        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Items + thumbnails */}
          <div className="rounded-lg bg-white border border-slate-200 p-3">
            <p className="text-[10px] font-bold uppercase text-slate-400">Products in this dispatch</p>
            <div className="mt-2 space-y-2">
              {orderSummary.items.slice(0, 4).map((it, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <div className="h-9 w-9 overflow-hidden rounded border border-slate-150 bg-slate-50">
                    {it.image ? (
                      <img src={it.image} alt={it.title} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-slate-300">
                        <Package className="h-3.5 w-3.5" />
                      </div>
                    )}
                  </div>
                  <p className="flex-1 truncate text-xs font-semibold text-slate-700">
                    {it.quantity} × {it.title || "Item"}
                  </p>
                  <p className="text-[11px] font-bold text-slate-500">{money(it.price * it.quantity)}</p>
                </div>
              ))}
              {orderSummary.items.length > 4 && (
                <p className="text-[10px] text-slate-400">
                  +{orderSummary.items.length - 4} more item(s)
                </p>
              )}
            </div>
          </div>

          {/* Route + buyer */}
          <div className="rounded-lg bg-white border border-slate-200 p-3 space-y-2 text-xs">
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-400">Pickup</p>
              <p className="font-semibold text-slate-700 flex items-start gap-1.5">
                <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0 text-blue-600" />
                {orderSummary.pickup || "Your shop"}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-400">Drop-off</p>
              <p className="font-semibold text-slate-700 flex items-start gap-1.5">
                <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0 text-emerald-600" />
                {orderSummary.destination || "Buyer address"}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-400">Buyer</p>
              <p className="font-semibold text-slate-700">
                {orderSummary.buyer?.userName || "—"}
                {selected.addressInfo?.phone && (
                  <span className="ml-2 inline-flex items-center gap-1 text-slate-500">
                    <Phone className="h-3 w-3" />
                    {selected.addressInfo.phone}
                  </span>
                )}
              </p>
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Cargo title — what couriers see as the headline on the
            marketplace card. Seeded with the lead product so it's
            meaningful by default, but always editable so the seller
            can refine the public listing language. */}
        <div>
          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
            Cargo title (shown on the courier marketplace)
          </label>
          <input
            type="text"
            required
            value={itemTitle}
            onChange={(e) => setItemTitle(e.target.value)}
            placeholder={orderSummary.suggestedTitle}
            className="w-full text-sm px-3.5 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 bg-slate-50/50"
          />
          {orderSummary.suggestedTitle && itemTitle !== orderSummary.suggestedTitle && (
            <button
              type="button"
              onClick={() => setItemTitle(orderSummary.suggestedTitle)}
              className="mt-1 text-[10px] font-semibold text-blue-600 hover:underline"
            >
              Use suggested: "{orderSummary.suggestedTitle}"
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Cargo Class</label>
            <select
              className="w-full text-sm px-3 py-2 border border-slate-200 rounded-lg bg-slate-50"
              value={itemType}
              onChange={(e) => setItemType(e.target.value)}
            >
              <option value="pottery">🏺 Fragile Pottery</option>
              <option value="textiles">🧶 Finished Textiles</option>
              <option value="coffee">☕ Premium Coffee</option>
              <option value="woodwork">🪵 Traditional Wood</option>
              <option value="leather">💼 Treated Leather</option>
              <option value="general">📦 General Goods</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Transit Limit (Days)</label>
            <input
              type="number"
              min={1}
              max={90}
              className="w-full text-sm px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 bg-slate-50/50 font-mono"
              value={durationDays}
              onChange={(e) => setDurationDays(Number(e.target.value))}
            />
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
            Packing notes (pre-filled from order — edit if needed)
          </label>
          <textarea
            rows={3}
            className="w-full text-sm px-3.5 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 bg-slate-50/50"
            value={itemDescription}
            onChange={(e) => setItemDescription(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Distance (km)</label>
            <input
              type="number"
              min={1}
              className="w-full text-sm px-3.5 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 bg-slate-50/50 font-mono"
              value={distanceKm}
              onChange={(e) => setDistanceKm(Number(e.target.value))}
              placeholder="e.g. 125"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Courier Payout (ETB)</label>
            <input
              type="number"
              min={1}
              className="w-full text-sm px-3.5 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 bg-slate-50/50 font-mono"
              value={payout}
              onChange={(e) => setPayout(Number(e.target.value))}
              placeholder="e.g. 500"
            />
          </div>
        </div>

        {/* Crash damage clause */}
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/60">
          <div className="flex justify-between items-center mb-1">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center gap-1">
              <Shield className="w-4 h-4 text-blue-600" />
              Crash & Destruction Agent Liability
            </label>
            <span className="text-sm font-bold text-blue-600 font-mono">{agentLiabilityPercent}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            className="w-full accent-blue-600 cursor-pointer"
            value={agentLiabilityPercent}
            onChange={(e) => setAgentLiabilityPercent(Number(e.target.value))}
          />
          <p className="text-[10px] text-slate-400 mt-1.5 leading-relaxed">
            Percentage of merchandise replacement value the courier must pay immediately if cargo gets dropped, crushed, or water-damaged during carriage.
          </p>
        </div>

        {/* Unreachable Receiver Plan */}
        <div>
          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">No-Contact Receiver Action Plan</label>
          <textarea
            rows={2}
            className="w-full text-sm px-3.5 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 bg-slate-50/50"
            value={unreachableReceiverPlan}
            onChange={(e) => setUnreachableReceiverPlan(e.target.value)}
            placeholder="If buyer is unreachable on day of delivery: ..."
          />
        </div>

        {/* Payment selection */}
        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Artisan Payment Method</label>
          <div className="grid grid-cols-4 gap-2">
            {["chapa", "telebirr", "paypal", "cod"].map((method) => (
              <button
                key={method}
                type="button"
                onClick={() => setPaymentMethod(method)}
                className={`py-1.5 px-1 text-[10px] font-bold uppercase rounded border text-center transition-all ${
                  paymentMethod === method
                    ? "bg-blue-600 text-white border-transparent shadow-sm"
                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {method}
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={postingLoading}
          className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 text-white font-medium rounded-lg text-xs transition-all shadow flex items-center justify-center gap-2 mt-4"
        >
          {postingLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Broadcasting dispatch...
            </>
          ) : (
            <>
              <CheckCircle className="w-4 h-4" />
              Publish Secure Dispatch Order
            </>
          )}
        </button>
      </form>
    </div>
  );
}
