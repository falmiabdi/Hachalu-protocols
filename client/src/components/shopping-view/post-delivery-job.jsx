import React, { useState } from "react";
import { useDispatch } from "react-redux";
import { createDeliveryJob } from "@/store/delivery/tracking-slice";
import { useToast } from "@/components/ui/use-toast";
import { Loader2, CheckCircle, Shield } from "lucide-react";

export default function PostDeliveryJob({ onClose, onSuccess }) {
  const dispatch = useDispatch();
  const { toast } = useToast();

  const [itemTitle, setItemTitle] = useState("");
  const [itemType, setItemType] = useState("pottery");
  const [itemDescription, setItemDescription] = useState("");
  const [departure, setDeparture] = useState("");
  const [destination, setDestination] = useState("");
  const [durationDays, setDurationDays] = useState(7);
  const [distanceKm, setDistanceKm] = useState(0);
  const [payout, setPayout] = useState(0);
  const [agentLiabilityPercent, setAgentLiabilityPercent] = useState(50);
  const [unreachableReceiverPlan, setUnreachableReceiverPlan] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("chapa");
  const [postingLoading, setPostingLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!itemTitle || !departure || !destination) {
      toast({ title: "Please fill all required fields", variant: "destructive" });
      return;
    }

    setPostingLoading(true);
    try {
      const response = await dispatch(
        createDeliveryJob({
          itemTitle,
          itemType,
          itemDescription,
          pickupLocation: { address: departure, city: departure },
          deliveryLocation: { address: destination, city: destination },
          distanceKm: Number(distanceKm) || 0,
          payout: Number(payout) || 0,
          estimatedDays: durationDays,
          agentLiabilityPercent,
          unreachableReceiverPlan,
          paymentMethod,
        })
      ).unwrap();

      if (response?.success) {
        toast({ title: "Job posted successfully!" });
        if (onSuccess) onSuccess();
      }
    } catch (err) {
      toast({ title: "Failed to post job", variant: "destructive", description: err.message });
    } finally {
      setPostingLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 md:p-8 shadow-sm text-left">
      <div className="flex justify-between items-center pb-4 border-b border-slate-150 mb-6">
        <div>
          <h2 className="font-sans font-bold text-xl text-slate-800">Post New Export Cargo</h2>
          <p className="text-xs text-slate-500">Provide route specifications, crash liability splits and backup unreachable plans.</p>
        </div>
        <button
          onClick={onClose}
          className="text-slate-400 hover:text-slate-900 text-xs font-semibold transition bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5"
        >
          Cancel
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Item Title / Cargo Label</label>
          <input
            type="text"
            required
            className="w-full text-sm px-3.5 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 bg-slate-50/50"
            placeholder="e.g. 5 Crates of Traditional Handcrafted Clay Wanza Beer Mugs"
            value={itemTitle}
            onChange={(e) => setItemTitle(e.target.value)}
          />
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
          <label className="block text-[10px] font-bold text-slate-500 uppercase block mb-1">Detailed Packing Description</label>
          <textarea
            rows={2}
            className="w-full text-sm px-3.5 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 bg-slate-50/50"
            placeholder="We wrap individual items with dry wool fleece, placed in tightly locked heavy wood containers..."
            value={itemDescription}
            onChange={(e) => setItemDescription(e.target.value)}
          />
        </div>

<div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Departure (Origin)</label>
            <input
              type="text"
              required
              className="w-full text-sm px-3.5 py-2 border border-slate-200 rounded-lg bg-slate-50/50"
              value={departure}
              onChange={(e) => setDeparture(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">target Destination</label>
            <input
              type="text"
              required
              className="w-full text-sm px-3.5 py-2 border border-slate-200 rounded-lg bg-slate-50/50"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
            />
          </div>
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
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Payout (ETB)</label>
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
            {['chapa', 'telebirr', 'paypal', 'cod'].map(method => (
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
