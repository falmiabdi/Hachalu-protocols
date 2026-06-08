import React, { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  browseJobs,
  fetchMyContracts,
  applyForJob,
  updateJobStatus,
  fetchAgentEarnings
} from "@/store/delivery/tracking-slice";
import { useToast } from "@/components/ui/use-toast";
import { getSocket } from "@/lib/socket";
import {
  ClipboardList,
  Globe,
  Loader2,
  AlertTriangle,
  ChevronRight,
  ShieldCheck,
  FileText,
  CheckCircle,
  Package,
  ImageOff,
  MapPin,
  User as UserIcon,
  X,
  RefreshCw,
  Sparkles,
  Users,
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

  // Detail-view modal — null = no modal open, otherwise the full job
  // object whose card the agent clicked. Lets the courier see every
  // package thumbnail / buyer detail / contract term before applying.
  const [detailJob, setDetailJob] = useState(null);

  const [updatingLogJobId, setUpdatingLogJobId] = useState(null);
  const [logLoading, setLogLoading] = useState(false);

  // Marketplace filters (wired to browseJobs query params)
  const [filters, setFilters] = useState({ serviceArea: "", vehicleType: "", riskLevel: "" });
  // Live ref into `filters` so refresh() can read the latest values
  // without being recreated on every keystroke (which would cascade
  // into a refetch loop).
  const filtersRef = useRef(filters);
  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);

  // Reusable refresher so the manual button, the auto-poll, and the
  // socket subscription all go through the same code path. Stable
  // identity (no deps) so the mount effect runs exactly once.
  const refresh = useCallback(() => {
    const f = filtersRef.current || {};
    dispatch(browseJobs(
      Object.fromEntries(Object.entries(f).filter(([, v]) => v))
    ));
    dispatch(fetchMyContracts());
  }, [dispatch]);

  useEffect(() => {
    refresh();

    // ── Live marketplace updates ────────────────────────────────────
    // Subscribe to job-lifecycle socket events broadcast by the server:
    //   • job:new   → a seller just posted a freight job. We refetch so
    //                 the marketplace card shows up at the top live,
    //                 mirroring how Upwork surfaces newly-posted jobs.
    //   • job:taken → some other agent's bid was accepted (or the seller
    //                 directly invited an agent). Refetch to remove the
    //                 stale card from this agent's list.
    const socket = getSocket();
    const onJobChange = () => refresh();
    socket.on("job:new", onJobChange);
    socket.on("job:taken", onJobChange);

    // Safety net: every 30 s pull a fresh list in case a socket event
    // was dropped (intermittent network) or the marketplace was opened
    // before the socket connected.
    const interval = setInterval(refresh, 30000);

    return () => {
      socket.off("job:new", onJobChange);
      socket.off("job:taken", onJobChange);
      clearInterval(interval);
    };
  }, [refresh]);

  const applyFilters = (e) => {
    e?.preventDefault();
    refresh();
  };

  const clearFilters = () => {
    setFilters({ serviceArea: "", vehicleType: "", riskLevel: "" });
    // setFilters is async; queue the fetch on the next tick so the
    // refresh() call reads the cleared filters from the ref.
    setTimeout(refresh, 0);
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
        <div className="flex items-center justify-between">
          <h3 className="font-display font-extrabold text-xl text-gray-950 flex items-center gap-2">
            <Globe className="w-5 h-5 text-amber-700" />
            Open Freight Board ({availableJobs?.length || 0})
          </h3>
          {/* Manual refresh — useful when the agent suspects they're
              looking at a stale list (e.g. socket reconnect). Acts as
              an instant complement to the 30s auto-poll. */}
          <button
            type="button"
            onClick={refresh}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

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
            <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center">
              <Globe className="mx-auto h-8 w-8 text-slate-300" />
              {/* Distinguish "filters are hiding everything" from "nothing
                  posted yet" so the agent knows whether to clear filters
                  or simply wait for new jobs. */}
              {filters.serviceArea || filters.vehicleType || filters.riskLevel ? (
                <>
                  <p className="mt-3 text-sm font-bold text-slate-700">
                    No jobs match your filters
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Try clearing them to see the full freight board.
                  </p>
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Clear filters
                  </button>
                </>
              ) : (
                <>
                  <p className="mt-3 text-sm font-bold text-slate-700">
                    The freight board is quiet right now
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    New dispatches will appear here the moment a seller posts one.
                  </p>
                </>
              )}
            </div>
          ) : (
            availableJobs.map((job) => {
              // Order-linked jobs carry a snapshot of the buyer's cart
              // captured at posting time — render the first product
              // thumbnail and item count so the agent grasps the
              // parcel at a glance.
              const snap = job.orderSnapshot;
              const heroImage = snap?.items?.find((i) => i.image)?.image;
              const isOrderLinked = job.jobType === "order_delivery";
              // "NEW" badge for anything posted in the last hour, so
              // the agent's eye is drawn to listings they haven't seen
              // before. Mirrors Upwork's freshness indicator.
              const isFresh =
                job.postedAt &&
                Date.now() - new Date(job.postedAt).getTime() < 60 * 60 * 1000;
              const bidCount = (job.applicants || []).length;
              return (
                <div
                  key={job._id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setDetailJob(job)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setDetailJob(job);
                    }
                  }}
                  className="bg-white rounded-3xl border border-gray-100 p-5 shadow-sm space-y-4 cursor-pointer transition hover:border-blue-300 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <div className="flex gap-3">
                    {/* Hero thumbnail — product photo for order-linked jobs,
                        category emoji card for free-form jobs. */}
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                      {heroImage ? (
                        <img src={heroImage} alt={job.itemTitle} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-300">
                          <Package className="h-6 w-6" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] uppercase font-bold p-1 bg-amber-50 text-amber-800 border rounded">
                          🏺 {job.itemType}
                        </span>
                        {isOrderLinked && (
                          <span className="text-[10px] uppercase font-bold px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-100 rounded">
                            From order
                          </span>
                        )}
                        {isFresh && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-black uppercase text-emerald-700">
                            <Sparkles className="h-3 w-3" /> New
                          </span>
                        )}
                        {bidCount > 0 && (
                          <span
                            title={`${bidCount} agent${bidCount === 1 ? "" : "s"} already applied`}
                            className="inline-flex items-center gap-0.5 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700"
                          >
                            <Users className="h-3 w-3" /> {bidCount} bid{bidCount === 1 ? "" : "s"}
                          </span>
                        )}
                        {snap?.itemCount > 0 && (
                          <span className="text-[10px] font-mono text-slate-500">
                            {snap.itemCount} item{snap.itemCount === 1 ? "" : "s"}
                          </span>
                        )}
                      </div>
                      <h4 className="font-display font-bold text-gray-900 text-base mt-1 truncate">{job.itemTitle}</h4>
                      <p className="mt-0.5 text-[11px] font-bold text-gray-500">
                        {job.pickupLocation?.address?.split(",")[0] || "Origin"} → {job.deliveryLocation?.address?.split(",")[0] || "Destination"}
                        {snap?.buyerName && <span className="ml-2 text-slate-400">· buyer {snap.buyerName}</span>}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-[10px] uppercase text-gray-400 font-bold block">Payout</span>
                      <span className="text-sm font-black text-emerald-700">{job.payout} ETB</span>
                    </div>
                  </div>

                  {/* Extra image strip for order-linked jobs with several products */}
                  {snap?.items?.length > 1 && (
                    <div className="flex gap-1">
                      {snap.items.slice(0, 6).map((it, idx) => (
                        <div key={`${it.productId}-${idx}`} className="h-10 w-10 overflow-hidden rounded border border-slate-150 bg-slate-50">
                          {it.image ? (
                            <img src={it.image} alt={it.title} className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-slate-300">
                              <ImageOff className="h-3.5 w-3.5" />
                            </div>
                          )}
                        </div>
                      ))}
                      {snap.items.length > 6 && (
                        <div className="flex h-10 w-10 items-center justify-center rounded border border-slate-150 bg-slate-50 text-[10px] font-bold text-slate-500">
                          +{snap.items.length - 6}
                        </div>
                      )}
                    </div>
                  )}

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
                      Payment Escrow: <strong>{job.paymentMethod?.toUpperCase() || job.payoutMethod?.toUpperCase()}</strong>
                    </span>
                    <button
                      onClick={(e) => {
                        // Stop the card's click handler so we don't open
                        // the detail modal on top of the bid modal.
                        e.stopPropagation();
                        handleOpenBidModal(job._id);
                      }}
                      className="bg-yellow-500 hover:bg-yellow-600 font-bold px-4 py-2 text-brand-dark rounded-xl text-xs transition shadow flex items-center gap-1"
                    >
                      Apply for Carriage <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* DETAIL MODAL — opens when an agent clicks a marketplace card.
          Shows every product image, full route + buyer info, and the
          contract terms so the courier can decide before bidding. */}
      {detailJob && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setDetailJob(null)}
        >
          <div
            className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] uppercase font-bold p-1 bg-amber-50 text-amber-800 border rounded">
                    🏺 {detailJob.itemType}
                  </span>
                  {detailJob.jobType === "order_delivery" && (
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-100 rounded">
                      Order-linked
                    </span>
                  )}
                </div>
                <h3 className="mt-1 font-display text-lg font-extrabold text-slate-900">
                  {detailJob.itemTitle}
                </h3>
                <p className="text-[11px] text-slate-500 italic">
                  "{detailJob.itemDescription || "Awaiting details from poster…"}"
                </p>
              </div>
              <button
                onClick={() => setDetailJob(null)}
                className="rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Product gallery (only for order-linked jobs) */}
            {detailJob.orderSnapshot?.items?.length > 0 && (
              <div className="mt-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Parcel contents ({detailJob.orderSnapshot.itemCount} item{detailJob.orderSnapshot.itemCount === 1 ? "" : "s"})
                </p>
                <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {detailJob.orderSnapshot.items.map((it, idx) => (
                    <div key={`${it.productId}-${idx}`} className="rounded-xl border border-slate-200 bg-white p-2">
                      <div className="h-24 w-full overflow-hidden rounded-lg bg-slate-50">
                        {it.image ? (
                          <img src={it.image} alt={it.title} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-slate-300">
                            <ImageOff className="h-6 w-6" />
                          </div>
                        )}
                      </div>
                      <p className="mt-1.5 truncate text-[11px] font-bold text-slate-700">
                        {it.title || "Item"}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        Qty {it.quantity} · {it.price} ETB
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Route + buyer */}
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs">
                <p className="text-[10px] font-bold uppercase text-slate-400">Pickup</p>
                <p className="mt-1 flex items-start gap-1.5 font-semibold text-slate-700">
                  <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0 text-blue-600" />
                  {detailJob.pickupLocation?.address || "Origin"}
                </p>
                <p className="mt-3 text-[10px] font-bold uppercase text-slate-400">Drop-off</p>
                <p className="mt-1 flex items-start gap-1.5 font-semibold text-slate-700">
                  <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0 text-emerald-600" />
                  {detailJob.deliveryLocation?.address || "Destination"}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs space-y-2">
                <p className="text-[10px] font-bold uppercase text-slate-400">Recipient</p>
                <p className="flex items-center gap-1.5 font-semibold text-slate-700">
                  <UserIcon className="h-3.5 w-3.5 text-slate-500" />
                  {detailJob.orderSnapshot?.buyerName || "—"}
                </p>
                {detailJob.orderSnapshot?.buyerCity && (
                  <p className="text-slate-500">📍 {detailJob.orderSnapshot.buyerCity}</p>
                )}
                <p className="text-[10px] font-bold uppercase text-slate-400 pt-1">Transit Limit</p>
                <p className="font-semibold text-slate-700">{detailJob.estimatedDays} day{detailJob.estimatedDays === 1 ? "" : "s"}</p>
                <p className="text-[10px] font-bold uppercase text-slate-400 pt-1">Payout</p>
                <p className="font-black text-emerald-700">{detailJob.payout} ETB · {detailJob.payoutMethod?.toUpperCase() || detailJob.paymentMethod?.toUpperCase()}</p>
              </div>
            </div>

            {/* Contract terms */}
            <div className="mt-5 rounded-xl border border-amber-100 bg-amber-50/60 p-3 text-xs space-y-2">
              <p className="text-[10px] font-bold uppercase text-amber-700">Contract terms</p>
              <p className="text-slate-700">
                <span className="font-bold">Damage liability:</span>{" "}
                <span className="text-orange-900 font-black">{detailJob.contractTerms?.agentLiabilityPercent}%</span> on the courier
              </p>
              <p className="text-slate-700">
                <span className="font-bold">Unreachable receiver:</span>{" "}
                {detailJob.contractTerms?.unreachablePlan || "Hold at local hub"}
              </p>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setDetailJob(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
              >
                Close
              </button>
              <button
                onClick={() => {
                  handleOpenBidModal(detailJob._id);
                  setDetailJob(null);
                }}
                className="flex items-center gap-1 rounded-xl bg-yellow-500 px-4 py-2 text-xs font-bold text-brand-dark hover:bg-yellow-600"
              >
                Apply for Carriage <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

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
