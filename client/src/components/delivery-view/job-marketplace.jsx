import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  browseJobs,
  fetchMyContracts,
  applyForJob,
  updateJobStatus,
  fetchAgentEarnings
} from "@/store/delivery/tracking-slice";
import { useToast } from "@/components/ui/use-toast";
import {
  ClipboardList,
  Globe,
  Loader2,
  AlertTriangle,
  ChevronRight,
  ShieldCheck,
  FileText,
  CheckCircle,
} from "lucide-react";

export default function JobMarketplace() {
  const dispatch = useDispatch();
  const { toast } = useToast();
  const { availableJobs, myContracts, isLoading } = useSelector(state => state.deliveryTracking);
  const { user } = useSelector(state => state.auth);

  const [biddingJobId, setBiddingJobId] = useState(null);
  const [bidPrice, setBidPrice] = useState(1000);
  const [bidProposal, setBidProposal] = useState("");
  const [bidLoading, setBidLoading] = useState(false);
  
  const [updatingLogJobId, setUpdatingLogJobId] = useState(null);
  const [logLoading, setLogLoading] = useState(false);

  // Marketplace filters (wired to browseJobs query params)
  const [filters, setFilters] = useState({ serviceArea: "", vehicleType: "", riskLevel: "" });

  useEffect(() => {
    dispatch(browseJobs());
    dispatch(fetchMyContracts());
  }, [dispatch]);

  const applyFilters = (e) => {
    e?.preventDefault();
    const params = Object.fromEntries(
      Object.entries(filters).filter(([, v]) => v)
    );
    dispatch(browseJobs(params));
  };

  const clearFilters = () => {
    setFilters({ serviceArea: "", vehicleType: "", riskLevel: "" });
    dispatch(browseJobs());
  };

  const handleOpenBidModal = (jobId) => {
    setBiddingJobId(jobId);
    setBidPrice(1500);
    setBidProposal("I have the right vehicle and experience for this delivery.");
  };

  const handleSubmitBidForm = async (e) => {
    e.preventDefault();
    setBidLoading(true);
    try {
      const stamp = `SIG-AGENT-[${user?.userName?.toUpperCase() || 'AGENT'}]-STAMP-${new Date().toLocaleDateString()}`;
      await dispatch(applyForJob({
        jobId: biddingJobId,
        proposedPrice: bidPrice,
        proposalText: bidProposal,
        agentSignature: stamp
      })).unwrap();
      toast({ title: "Application submitted successfully!" });
      setBiddingJobId(null);
      dispatch(browseJobs());
    } catch (err) {
      toast({ title: "Failed to apply", variant: "destructive", description: err.message });
    } finally {
      setBidLoading(false);
    }
  };

  const handleUpdateStatus = async (jobId, status, note, location) => {
    setLogLoading(true);
    setUpdatingLogJobId(jobId);
    try {
      await dispatch(updateJobStatus({
        jobId,
        status,
        note,
        location
      })).unwrap();
      toast({ title: `Status updated to ${status}` });
      dispatch(fetchMyContracts());
    } catch (err) {
      toast({ title: "Failed to update status", variant: "destructive", description: err.message });
    } finally {
      setLogLoading(false);
      setUpdatingLogJobId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 text-left">
      {/* LEFT COLUMN: ACTIVE CONTRACTS */}
      <div className="lg:col-span-5 space-y-6">
        <h3 className="font-display font-extrabold text-xl text-gray-950 mb-3 flex items-center gap-2">
          <ClipboardList className="w-5 h-5 text-amber-700" />
          Your Carrier Engagements ({myContracts?.length || 0})
        </h3>

        {(!myContracts || myContracts.length === 0) ? (
          <div className="bg-gray-50 border border-gray-100 p-6 rounded-3xl text-center text-gray-450 italic text-xs">
            You do not have any active agreements assigned. Review the Open Job Board to apply!
          </div>
        ) : (
          <div className="space-y-4">
            {myContracts.map(job => (
              <div key={job._id} className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm space-y-4">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <span className="text-[10px] font-mono bg-blue-100 text-blue-900 uppercase font-black px-2.5 py-0.5 rounded">
                      {job.status.replace("_", " ")}
                    </span>
                    <h4 className="font-display font-bold text-gray-950 text-base mt-2">{job.itemTitle}</h4>
                    <p className="text-xs text-gray-500">Departing: {job.pickupLocation?.address} → Receiving: {job.deliveryLocation?.address}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-extrabold uppercase bg-amber-50 border border-amber-200 px-3 py-1 rounded-full text-amber-950">
                      {job.paymentMethod}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 p-3 bg-gray-50 rounded-2xl text-xs">
                  <div>
                    <span className="text-gray-400 block text-[10px] uppercase font-bold">Unreachable Receiver contingency</span>
                    <span className="text-gray-800 font-medium">{job.contractTerms?.unreachablePlan}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[10px] uppercase font-bold">Incidents Liability Policy</span>
                    <span className="text-orange-900 font-black">{job.contractTerms?.agentLiabilityPercent}% damage driver liability.</span>
                  </div>
                </div>

                <div className="border-t border-gray-100/80 pt-4">
                  <div className="flex items-center justify-between pb-3">
                    <h5 className="text-xs font-bold text-gray-800 uppercase tracking-widest">Update Shipment Status</h5>
                    <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                      Bilateral Legals Signed ✓
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleUpdateStatus(job._id, "picked_up", "Cargo packages loaded.", job.pickupLocation?.address)}
                      disabled={logLoading && updatingLogJobId === job._id}
                      className="py-1.5 px-2 bg-gray-100 hover:bg-yellow-100 border rounded-lg text-left text-[11px] font-bold"
                    >
                      📦 Pick Up Cargo
                    </button>
                    <button
                      onClick={() => handleUpdateStatus(job._id, "in_transit", "Truck moving en-route.", "On Route")}
                      disabled={logLoading && updatingLogJobId === job._id}
                      className="py-1.5 px-2 bg-gray-100 hover:bg-yellow-100 border rounded-lg text-left text-[11px] font-bold"
                    >
                      🚚 En Route
                    </button>
                    <button
                      onClick={() => handleUpdateStatus(job._id, "out_for_delivery", "Arrived in destination.", job.deliveryLocation?.address)}
                      disabled={logLoading && updatingLogJobId === job._id}
                      className="py-1.5 px-2 bg-gray-100 hover:bg-yellow-100 border rounded-lg text-left text-[11px] font-bold"
                    >
                      🏘️ Out for Delivery
                    </button>
                    <button
                      onClick={() => handleUpdateStatus(job._id, "delivered", "Mission successful.", job.deliveryLocation?.address)}
                      disabled={logLoading && updatingLogJobId === job._id}
                      className="py-1.5 px-2 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 border-emerald-300 border rounded-lg text-left text-[11px] font-bold"
                    >
                      🤝 Confirm Delivered
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* RIGHT COLUMN: OPEN JOB BOARD */}
      <div className="lg:col-span-7 space-y-6">
        <h3 className="font-display font-extrabold text-xl text-gray-950 mb-3 flex items-center gap-2">
          <Globe className="w-5 h-5 text-amber-700" />
          Open Freight Board ({availableJobs?.length || 0})
        </h3>

        {/* Filter & search bar */}
        <form
          onSubmit={applyFilters}
          className="flex flex-wrap items-end gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm"
        >
          <div className="flex-1 min-w-[150px]">
            <label className="mb-1 block text-[10px] font-bold uppercase text-slate-400">
              City (departure / destination)
            </label>
            <input
              value={filters.serviceArea}
              onChange={(e) => setFilters((f) => ({ ...f, serviceArea: e.target.value }))}
              placeholder="e.g. Addis Ababa"
              className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase text-slate-400">Vehicle</label>
            <select
              value={filters.vehicleType}
              onChange={(e) => setFilters((f) => ({ ...f, vehicleType: e.target.value }))}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
            >
              <option value="">Any</option>
              {["motorcycle", "bicycle", "car", "van", "truck"].map((v) => (
                <option key={v} value={v}>{v}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase text-slate-400">Risk</label>
            <select
              value={filters.riskLevel}
              onChange={(e) => setFilters((f) => ({ ...f, riskLevel: e.target.value }))}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
            >
              <option value="">Any</option>
              {["low", "medium", "high"].map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
          <button type="submit" className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700">
            Filter
          </button>
          <button type="button" onClick={clearFilters} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50">
            Clear
          </button>
        </form>

        <div className="space-y-4">
          {(!availableJobs || availableJobs.length === 0) ? (
            <p className="text-xs text-gray-400 italic">No available openings. Standard alerts active.</p>
          ) : (
            availableJobs.map(job => (
              <div key={job._id} className="bg-white rounded-3xl border border-gray-100 p-5 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] uppercase font-bold p-1 bg-amber-50 text-amber-800 border rounded">
                        🏺 {job.itemType}
                      </span>
                    </div>
                    <h4 className="font-display font-bold text-gray-900 text-base mt-2">{job.itemTitle}</h4>
                  </div>
                  <div className="text-left sm:text-right">
                    <span className="text-[10px] uppercase text-gray-400 font-bold block">Proposed route</span>
                    <span className="text-xs font-bold text-gray-800">{job.pickupLocation?.address?.split(",")[0]} → {job.deliveryLocation?.address?.split(",")[0]}</span>
                  </div>
                </div>

                <p className="text-xs text-gray-500 italic">"{job.itemDescription || "Awaiting details..."}"</p>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 bg-gray-50 p-3 rounded-2xl text-[11px]">
                  <div>
                    <span className="font-bold text-gray-400 block text-[9px] uppercase">Specified Delivery limits</span>
                    <span className="font-semibold text-gray-800">{job.estimatedDays} Days Duration</span>
                  </div>
                  <div>
                    <span className="font-bold text-gray-400 block text-[9px] uppercase">Damage policy rate</span>
                    <span className="font-black text-orange-950">{job.contractTerms?.agentLiabilityPercent}% penalty</span>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <span className="font-bold text-gray-400 block text-[9px] uppercase">Required Recipient backup</span>
                    <span className="font-medium text-amber-900 line-clamp-1">{job.contractTerms?.unreachablePlan}</span>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-3 border-t border-gray-100">
                  <span className="text-[10px] text-gray-500">
                    Payment Escrow: <strong>{job.paymentMethod?.toUpperCase()}</strong>
                  </span>
                  <button
                    onClick={() => handleOpenBidModal(job._id)}
                    className="bg-yellow-500 hover:bg-yellow-600 font-bold px-4 py-2 text-brand-dark rounded-xl text-xs transition shadow flex items-center gap-1"
                  >
                    Apply for Carriage <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* BID MODAL OVERLAY */}
      {biddingJobId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 border border-gray-100 max-w-md w-full shadow-2xl text-left">
            <h3 className="font-display font-extrabold text-gray-900 text-lg">Apply for Dispatch Order</h3>
            <p className="text-[11px] text-gray-400 mt-1">Submit proposal quote and state acceptance of liability rules.</p>
            
            <form onSubmit={handleSubmitBidForm} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Your Carriage Service Bid Fee (ETB)</label>
                <input
                  type="number"
                  className="w-full p-2.5 border rounded-xl font-mono"
                  required
                  value={bidPrice}
                  onChange={(e) => setBidPrice(Number(e.target.value))}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Courier Proposal Detail</label>
                <textarea
                  rows={4}
                  className="w-full text-xs p-2.5 border rounded-xl text-gray-700"
                  placeholder="Describe you experience transporting fragile materials in your vehicle..."
                  value={bidProposal}
                  onChange={(e) => setBidProposal(e.target.value)}
                />
              </div>

              <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl text-[10px] flex items-start gap-1.5 font-sans border border-emerald-100">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>By submitting this application, you conform strictly to the automatic contract terms and specified crash damage liability reimbursement % on the job post.</span>
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setBiddingJobId(null)}
                  className="px-4 py-2 border rounded-xl text-xs font-bold font-sans"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bidLoading}
                  className="px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-brand-dark rounded-xl text-xs font-bold flex items-center gap-1 shadow"
                >
                  {bidLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Submit Application Proposal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
