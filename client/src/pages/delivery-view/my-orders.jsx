import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchMyContracts,
  updateJobStatus,
  signContract,
  submitDeliveryProof,
} from "@/store/delivery/tracking-slice";
import {
  CheckCircle2,
  Navigation,
  PenLine,
  UploadCloud,
  Loader2,
  PackageCheck,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/use-toast";
import { ChatDialog } from "@/components/common/chat-panel";

// Forward status workflow for an assigned agent. Marking "delivered"
// no longer closes the job — the buyer must sign confirmation before
// escrow releases, so we phrase the final action accordingly.
const NEXT_STATUS = {
  accepted: { to: "picked_up", label: "Mark Picked Up" },
  picked_up: { to: "in_transit", label: "Start Transit" },
  in_transit: { to: "out_for_delivery", label: "Out for Delivery" },
  out_for_delivery: { to: "delivered", label: "Mark Delivered (awaiting buyer)" },
};

// States after the agent's part is done — the action buttons hide and
// the card becomes informational only.
const TERMINAL_AGENT_STATUSES = ["awaiting_buyer_confirmation", "closed", "failed", "cancelled"];

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function ContractCard({ job, onChanged }) {
  const dispatch = useDispatch();
  const { toast } = useToast();
  const { user } = useSelector((s) => s.auth);
  const [signing, setSigning] = useState(false);
  const [busy, setBusy] = useState(false);

  const bothSigned = job.contractSignedByPoster && job.contractSignedByAgent;
  const next = NEXT_STATUS[job.status];

  // For order-delivery jobs, chat in the shared order room (buyer + seller +
  // agent). For direct jobs, chat with the poster only.
  const chatContext =
    job.jobType === "order_delivery" && job.orderRef && job.subOrderRef
      ? { context: "order", orderId: job.orderRef, subOrderId: job.subOrderRef }
      : { context: "job", jobId: job._id };
  const chatLabel =
    job.jobType === "order_delivery" ? "Message buyer & seller" : "Message poster";

  const handleSign = async () => {
    setSigning(true);
    try {
      await dispatch(
        signContract({ jobId: job._id, signature: user?.userName })
      ).unwrap();
      toast({ title: "Contract signed" });
      onChanged();
    } catch (err) {
      toast({ title: "Sign failed", variant: "destructive", description: err.message });
    } finally {
      setSigning(false);
    }
  };

  const handleAdvance = async () => {
    if (!next) return;
    setBusy(true);
    try {
      await dispatch(
        updateJobStatus({
          jobId: job._id,
          status: next.to,
          note: `Package marked as ${next.to.replace(/_/g, " ")}.`,
          location: job.deliveryLocation?.city || "In transit",
        })
      ).unwrap();
      toast({ title: "Status updated" });
      onChanged();
    } catch (err) {
      toast({ title: "Update failed", variant: "destructive", description: err.message });
    } finally {
      setBusy(false);
    }
  };

  const handleProof = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      await dispatch(submitDeliveryProof({ jobId: job._id, deliveryProof: dataUrl })).unwrap();
      toast({ title: "Delivery proof uploaded" });
      onChanged();
    } catch (err) {
      toast({ title: "Upload failed", variant: "destructive", description: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm">
      <CardContent className="space-y-4 p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-center gap-4">
            <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
              <Navigation className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">{job.itemTitle}</h3>
              <p className="mt-1 text-xs font-medium text-slate-500">
                Dest: {job.deliveryLocation?.address} • Status:{" "}
                <span className="font-bold uppercase text-amber-600">
                  {job.status.replace(/_/g, " ")}
                </span>
              </p>
            </div>
          </div>
          <ChatDialog context={chatContext} label={chatLabel} />
        </div>

        {/* Signature status */}
        {job.contractContent && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-600">
                <span className="font-bold">Contract:</span>{" "}
                Poster {job.contractSignedByPoster ? "signed ✓" : "pending"} · You{" "}
                {job.contractSignedByAgent ? "signed ✓" : "pending"}
              </div>
              {!job.contractSignedByAgent && (
                <button
                  onClick={handleSign}
                  disabled={signing}
                  className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {signing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <PenLine className="h-3.5 w-3.5" />}
                  Sign Contract
                </button>
              )}
            </div>
            {!bothSigned && (
              <p className="mt-2 text-[11px] font-semibold text-amber-600">
                Both parties must sign before you can begin pickup.
              </p>
            )}
          </div>
        )}

        {/* Workflow actions */}
        <div className="flex flex-wrap items-center gap-3">
          {next && !TERMINAL_AGENT_STATUSES.includes(job.status) && (
            <button
              onClick={handleAdvance}
              disabled={busy || (next.to !== "accepted" && !bothSigned)}
              className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              {next.label}
            </button>
          )}

          {/* Proof upload (available from out_for_delivery onward, including
              while waiting on the buyer's signature). */}
          {["out_for_delivery", "delivered", "awaiting_buyer_confirmation"].includes(job.status) && (
            <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50">
              <UploadCloud className="h-4 w-4" />
              {job.deliveryProof ? "Replace proof" : "Upload proof"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleProof(e.target.files?.[0])}
              />
            </label>
          )}

          {job.deliveryProof && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
              <PackageCheck className="h-4 w-4" /> Proof uploaded
            </span>
          )}

          {job.status === "awaiting_buyer_confirmation" && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-700">
              Waiting for buyer confirmation — escrow releases once they sign.
            </span>
          )}
          {job.status === "closed" && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
              <CheckCircle2 className="h-3 w-3" /> Confirmed by buyer · escrow released
            </span>
          )}
        </div>

        {job.deliveryProof && (
          <img
            src={job.deliveryProof}
            alt="Delivery proof"
            className="mt-2 max-h-40 rounded-lg border border-slate-200 object-cover"
          />
        )}
      </CardContent>
    </Card>
  );
}

function DeliveryMyActiveOrders() {
  const dispatch = useDispatch();
  const { myContracts, isLoading } = useSelector((state) => state.deliveryTracking);
  const { user } = useSelector((s) => s.auth);

  useEffect(() => {
    dispatch(fetchMyContracts());
  }, [dispatch]);

  const refresh = () => dispatch(fetchMyContracts());

  const successRate = user?.deliveryInfo?.successRate || 0;
  const confirmedDeliveries = user?.deliveryInfo?.confirmedDeliveries || 0;
  const isTrusted = successRate >= 95 && confirmedDeliveries >= 10;

  return (
    <div className="animate-fade-in space-y-6 p-4 text-left md:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Active Contracts</h1>
          <p className="mt-1 text-xs font-semibold text-slate-500">
            Sign contracts, advance delivery status, and upload proof for packages you're delivering.
          </p>
        </div>
        {(successRate || confirmedDeliveries) ? (
          <div
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
              isTrusted ? "bg-amber-100 text-amber-700" : "bg-emerald-50 text-emerald-700"
            }`}
          >
            {isTrusted ? "Trusted Agent · " : ""}
            {successRate}% success
            <span className="font-normal text-slate-500">· {confirmedDeliveries} confirmed</span>
          </div>
        ) : null}
      </div>

      {isLoading && (!myContracts || myContracts.length === 0) ? (
        <Skeleton className="h-64 rounded-xl bg-slate-100" />
      ) : myContracts?.length > 0 ? (
        <div className="space-y-4">
          {myContracts.map((job) => (
            <ContractCard key={job._id} job={job} onChanged={refresh} />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
          No active contracts found. Apply for jobs in the marketplace.
        </div>
      )}
    </div>
  );
}

export default DeliveryMyActiveOrders;
