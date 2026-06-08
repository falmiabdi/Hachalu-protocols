import { useEffect, useState } from "react";
import axios from "axios";
import { Star } from "lucide-react";
import { API_BASE_URL } from "@/lib/api";

/**
 * Shared rating widgets used by buyer, seller, and (potentially) admin
 * order-detail views. The server's /api/shop/feedback/:orderId/:subOrderId
 * GET returns the pending prompts the requester still owes, so each
 * view simply mounts <RatingPanel orderId subOrder /> and the right
 * widgets render based on the requester's role + relationships.
 */

export function StarPicker({ value, onChange, disabled }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          disabled={disabled}
          aria-label={`${n} star${n === 1 ? "" : "s"}`}
          className={`p-0.5 ${value >= n ? "text-amber-500" : "text-slate-300"} hover:text-amber-400 disabled:cursor-not-allowed`}
        >
          <Star className="h-5 w-5" fill={value >= n ? "currentColor" : "none"} />
        </button>
      ))}
    </div>
  );
}

export function FeedbackRow({ orderId, subOrderId, target, onSubmitted, onSkipped }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    setError("");
    if (rating < 1 || rating > 5) {
      setError("Pick a 1–5 star rating.");
      return;
    }
    setBusy(true);
    try {
      await axios.post(
        `${API_BASE_URL}/api/shop/feedback`,
        {
          orderId,
          subOrderId,
          toUserId: target.toUserId,
          toRole: target.toRole,
          rating,
          comment: comment.trim(),
        },
        { withCredentials: true }
      );
      onSubmitted?.();
    } catch (e) {
      setError(e?.response?.data?.message || "Could not submit rating.");
    } finally {
      setBusy(false);
    }
  };

  const label =
    target.toRole === "seller"
      ? "Rate the seller"
      : target.toRole === "delivery_agent"
        ? "Rate the delivery agent"
        : "Rate the buyer";

  return (
    <div className="rounded-md border border-slate-200 bg-white p-3">
      <p className="text-xs font-bold text-slate-800">{label}</p>
      <div className="mt-1.5">
        <StarPicker value={rating} onChange={setRating} disabled={busy} />
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Optional comment"
        rows={2}
        className="mt-2 w-full rounded-md border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-500"
      />
      {error && <p className="mt-1 text-[11px] font-semibold text-red-600">{error}</p>}
      <div className="mt-2 flex items-center gap-2">
        <button
          onClick={submit}
          disabled={busy || rating < 1}
          className="rounded-md bg-blue-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {busy ? "Submitting…" : "Submit"}
        </button>
        <button
          onClick={onSkipped}
          disabled={busy}
          className="rounded-md border border-slate-200 px-3 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
        >
          Skip
        </button>
      </div>
    </div>
  );
}

export function RatingPanel({ orderId, subOrderId, refreshKey = 0, title = "Leave feedback (optional)" }) {
  const [prompts, setPrompts] = useState(null);
  const [skipped, setSkipped] = useState({});

  const load = async () => {
    try {
      const res = await axios.get(
        `${API_BASE_URL}/api/shop/feedback/${orderId}/${subOrderId}`,
        { withCredentials: true }
      );
      setPrompts(res.data?.data?.prompts || []);
    } catch {
      setPrompts([]);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId, subOrderId, refreshKey]);

  if (!prompts) return null;
  const visible = prompts.filter((p) => !skipped[p.toUserId]);
  if (!visible.length) return null;

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3">
      <p className="mb-2 text-xs font-bold text-slate-800">{title}</p>
      <div className="grid gap-2">
        {visible.map((t) => (
          <FeedbackRow
            key={`${t.toUserId}-${t.toRole}`}
            orderId={orderId}
            subOrderId={subOrderId}
            target={t}
            onSubmitted={load}
            onSkipped={() => setSkipped((m) => ({ ...m, [t.toUserId]: true }))}
          />
        ))}
      </div>
    </div>
  );
}
