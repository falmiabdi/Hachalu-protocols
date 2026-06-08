import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  browseJobs,
  fetchMyContracts,
  applyForJob,
  updateJobStatus,
  signContract,
} from "@/store/delivery/tracking-slice";
import { useToast } from "@/components/ui/use-toast";
import { getSocket } from "@/lib/socket";
import {
  ClipboardList,
  Globe,
  Loader2,
  ChevronRight,
  ShieldCheck,
  Package,
  ImageOff,
  MapPin,
  User as UserIcon,
  X,
  RefreshCw,
  Sparkles,
  Users,
  CheckCircle2,
  Lock,
  FileText,
  PenLine,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

// "Posted in the last hour" — drives the green NEW pill + pulsing ring.
const FRESH_WINDOW_MS = 60 * 60 * 1000;

export default function JobMarketplace() {
  const dispatch = useDispatch();
  const { toast } = useToast();
  const { availableJobs, myContracts, isLoading } = useSelector(
    (state) => state.deliveryTracking
  );
  const { user } = useSelector((state) => state.auth);

  const [biddingJobId, setBiddingJobId] = useState(null);
  const [bidPrice, setBidPrice] = useState(1000);
  const [bidProposal, setBidProposal] = useState("");
  const [bidLoading, setBidLoading] = useState(false);
  // Brief in-modal "Applied!" confirmation before the modal closes, so the
  // agent sees a clear success beat instead of an instant disappearance.
  const [bidSuccess, setBidSuccess] = useState(false);

  // Detail-view modal — null = no modal open, otherwise the full job.
  const [detailJob, setDetailJob] = useState(null);

  const [updatingLogJobId, setUpdatingLogJobId] = useState(null);
  const [logLoading, setLogLoading] = useState(false);

  // Track jobs the agent JUST applied to, so the card switches to the
  // "Applied ✓" state instantly (before the server round-trip lands).
  const [optimisticApplied, setOptimisticApplied] = useState(() => new Set());

  // Per-contract UI state for the read-and-sign flow:
  //   expandedContractId — which contract reader is open (default: the
  //                        first un-signed contract on mount so the agent
  //                        sees terms without an extra click)
  //   signatureName      — typed full name (per job) → signature value
  //   agreedTerms        — required ack that the terms are legally binding
  //   signingJobId       — the job currently being submitted (spinner)
  const [expandedContractId, setExpandedContractId] = useState(null);
  const [signatureName, setSignatureName] = useState({});
  const [agreedTerms, setAgreedTerms] = useState({});
  const [signingJobId, setSigningJobId] = useState(null);

  // Marketplace filters (wired to browseJobs query params)
  const [filters, setFilters] = useState({
    serviceArea: "",
    vehicleType: "",
    riskLevel: "",
  });
  const filtersRef = useRef(filters);
  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);

  const refresh = useCallback(() => {
    const f = filtersRef.current || {};
    dispatch(
      browseJobs(Object.fromEntries(Object.entries(f).filter(([, v]) => v)))
    );
    dispatch(fetchMyContracts());
  }, [dispatch]);

  useEffect(() => {
    refresh();

    // Live marketplace updates:
    //   job:new    → a seller just posted; refetch so it appears at top.
    //   job:taken  → some other agent won; refetch so it disappears.
    //   job:bid    → another agent placed a bid; we patch the bid count
    //                in place so the "N bids" pill ticks live.
    //   job:status → assigned job advanced status; refresh my contracts.
    const socket = getSocket();
    const onJobChange = () => refresh();
    const onBid = ({ _id, bidCount }) => {
      // Cheaper than a full refetch — Redux state stays consistent because
      // the next poll/refresh will reconcile anyway. We just keep the pill
      // visually live in the meantime.
      const card = document.querySelector(`[data-job-id="${_id}"] [data-bid-pill]`);
      if (card) card.textContent = `${bidCount} bid${bidCount === 1 ? "" : "s"}`;
    };
    const onStatus = () => dispatch(fetchMyContracts());
    socket.on("job:new", onJobChange);
    socket.on("job:taken", onJobChange);
    socket.on("job:bid", onBid);
    socket.on("job:status", onStatus);

    const interval = setInterval(refresh, 30000);

    return () => {
      socket.off("job:new", onJobChange);
      socket.off("job:taken", onJobChange);
      socket.off("job:bid", onBid);
      socket.off("job:status", onStatus);
      clearInterval(interval);
    };
  }, [refresh, dispatch]);

  // Quick lookup of "did THIS agent already bid on this job?" — combines
  // server truth (the job.applicants array) with optimistic local state
  // for the few seconds between submit and next refetch.
  const appliedJobIds = useMemo(() => {
    const set = new Set(optimisticApplied);
    (availableJobs || []).forEach((job) => {
      if ((job.applicants || []).some((a) => {
        const aid = a.agentId?._id || a.agentId;
        return aid && user?.id && aid.toString() === user.id.toString();
      })) {
        set.add(job._id);
      }
    });
    return set;
  }, [availableJobs, optimisticApplied, user?.id]);

  const applyFilters = (e) => {
    e?.preventDefault();
    refresh();
  };

  const clearFilters = () => {
    setFilters({ serviceArea: "", vehicleType: "", riskLevel: "" });
    setTimeout(refresh, 0);
  };

  const handleOpenBidModal = (jobId) => {
    if (appliedJobIds.has(jobId)) return; // double-guard against re-apply
    setBiddingJobId(jobId);
    setBidPrice(1500);
    setBidProposal("I have the right vehicle and experience for this delivery.");
    setBidSuccess(false);
  };

  const handleSubmitBidForm = async (e) => {
    e.preventDefault();
    setBidLoading(true);
    try {
      const stamp = `SIG-AGENT-[${user?.userName?.toUpperCase() || "AGENT"}]-STAMP-${new Date().toLocaleDateString()}`;
      const targetJobId = biddingJobId;
      await dispatch(
        applyForJob({
          jobId: targetJobId,
          proposedPrice: bidPrice,
          proposalText: bidProposal,
          agentSignature: stamp,
        })
      ).unwrap();
      // Flip the card to "Applied" immediately — the refetch below will
      // confirm it, but we don't want to wait on a network round-trip
      // for the visual feedback.
      setOptimisticApplied((prev) => {
        const next = new Set(prev);
        next.add(targetJobId);
        return next;
      });
      setBidSuccess(true);
      // Brief celebration beat, then close + refresh.
      setTimeout(() => {
        setBiddingJobId(null);
        setBidSuccess(false);
        refresh();
      }, 1100);
    } catch (err) {
      const msg = err?.message || err?.payload?.message || "Failed to apply";
      toast({ title: msg, variant: "destructive" });
    } finally {
      setBidLoading(false);
    }
  };

  const handleSignContract = async (job) => {
    setSigningJobId(job._id);
    try {
      // Server falls back to "<userName> (e-signed <ISO>)" when no signature
      // is supplied. Send the typed name if there is one so the buyer's
      // chat handoff and the poster's panel show a recognisable string.
      const typed = (signatureName[job._id] || "").trim();
      const sig = typed
        ? `SIG-AGENT-[${typed.toUpperCase()}]-${new Date().toLocaleDateString()}`
        : undefined;
      await dispatch(signContract({ jobId: job._id, signature: sig })).unwrap();
      toast({ title: "Contract signed." });
      dispatch(fetchMyContracts());
    } catch (err) {
      toast({
        title: "Failed to sign",
        variant: "destructive",
        description: err?.message || err?.payload?.message,
      });
    } finally {
      setSigningJobId(null);
    }
  };

  const handleUpdateStatus = async (jobId, status, note, location) => {
    setLogLoading(true);
    setUpdatingLogJobId(jobId);
    try {
      await dispatch(updateJobStatus({ jobId, status, note, location })).unwrap();
      toast({ title: `Status updated to ${status.replace("_", " ")}` });
      dispatch(fetchMyContracts());
    } catch (err) {
      toast({
        title: "Failed to update status",
        variant: "destructive",
        description: err?.message || "",
      });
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

        {!myContracts || myContracts.length === 0 ? (
          <div className="bg-gray-50 border border-gray-100 p-6 rounded-3xl text-center text-gray-450 italic text-xs">
            You do not have any active agreements assigned. Review the Open Job
            Board to apply!
          </div>
        ) : (
          <div className="space-y-4">
            {myContracts.map((job) => {
              const bothSigned =
                job.contractSignedByPoster && job.contractSignedByAgent;
              return (
                <div
                  key={job._id}
                  className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm space-y-4 animate-card-pop-in"
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span className="text-[10px] font-mono bg-blue-100 text-blue-900 uppercase font-black px-2.5 py-0.5 rounded">
                        {job.status.replace("_", " ")}
                      </span>
                      <h4 className="font-display font-bold text-gray-950 text-base mt-2">
                        {job.itemTitle}
                      </h4>
                      <p className="text-xs text-gray-500">
                        Departing: {job.pickupLocation?.address} → Receiving:{" "}
                        {job.deliveryLocation?.address}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-extrabold uppercase bg-amber-50 border border-amber-200 px-3 py-1 rounded-full text-amber-950">
                        {job.payoutMethod}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 p-3 bg-gray-50 rounded-2xl text-xs">
                    <div>
                      <span className="text-gray-400 block text-[10px] uppercase font-bold">
                        Unreachable Receiver contingency
                      </span>
                      <span className="text-gray-800 font-medium">
                        {job.contractTerms?.unreachablePlan}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400 block text-[10px] uppercase font-bold">
                        Incidents Liability Policy
                      </span>
                      <span className="text-orange-900 font-black">
                        {job.contractTerms?.agentLiabilityPercent}% damage driver
                        liability.
                      </span>
                    </div>
                  </div>

                  {/* ── Read All Terms → Agree → Sign ───────────────────────
                     Mandatory four-step path before transit can begin:
                       1. The full contract text is shown (auto-expanded).
                       2. A government-binding framing makes the legal
                          weight of the signature explicit.
                       3. An agreement checkbox must be ticked.
                       4. The agent types their full name and clicks Sign.
                     The Sign button stays disabled until BOTH the checkbox
                     and the name are present. The server still enforces
                     `contractContent` exists and rejects double-signing,
                     so this is a clean UX gate, not the only line of
                     defence. */}
                  {job.contractContent ? (
                    (() => {
                      const expanded = expandedContractId === job._id;
                      const typedName = (signatureName[job._id] || "").trim();
                      const agreed = !!agreedTerms[job._id];
                      const canSign = agreed && typedName.length >= 2;
                      const alreadySigned = !!job.contractSignedByAgent;
                      return (
                        <div className="rounded-2xl border-2 border-blue-200 bg-blue-50/40 p-4">
                          <div className="mb-2 flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wide text-blue-900">
                              <FileText className="h-4 w-4 text-blue-700" />
                              Read All Terms
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full bg-blue-900 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-white">
                              <ShieldCheck className="h-3 w-3" />
                              Legally binding · Gov. commerce code
                            </span>
                          </div>
                          <p className="mb-2 text-[10px] italic text-slate-500">
                            Drafted under StarGebeya's logistics charter and
                            the prevailing national commerce code. Your
                            e-signature below has the same weight as a
                            wet-ink signature on paper.
                          </p>

                          {/* Contract text — auto-expanded the first time
                             the card is rendered (so the agent sees the
                             terms without an extra click). Toggle to
                             collapse and save vertical space. */}
                          {(expanded || !alreadySigned) ? (
                            <div className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-lg border border-blue-100 bg-white p-3 font-mono text-[11px] leading-relaxed text-slate-700">
                              {job.contractContent}
                            </div>
                          ) : null}
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedContractId(expanded ? null : job._id)
                            }
                            className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 hover:text-blue-900"
                          >
                            {expanded ? (
                              <>
                                Collapse terms <ChevronUp className="h-3 w-3" />
                              </>
                            ) : (
                              <>
                                {alreadySigned ? "Re-read terms" : "Hide / show terms"}{" "}
                                <ChevronDown className="h-3 w-3" />
                              </>
                            )}
                          </button>

                          {/* Signature status row */}
                          <div className="mt-3 grid grid-cols-2 gap-2 text-[10px]">
                            <div
                              className={`rounded-lg border px-2 py-1.5 ${
                                job.contractSignedByPoster
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                  : "border-amber-200 bg-amber-50 text-amber-800"
                              }`}
                            >
                              <span className="block text-[9px] font-bold uppercase tracking-wide">
                                Poster
                              </span>
                              <span className="flex items-center gap-1 font-bold">
                                {job.contractSignedByPoster ? (
                                  <>
                                    <CheckCircle2 className="h-3 w-3" /> Signed
                                  </>
                                ) : (
                                  <>
                                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                                    Awaiting signature
                                  </>
                                )}
                              </span>
                            </div>
                            <div
                              className={`rounded-lg border px-2 py-1.5 ${
                                alreadySigned
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                  : "border-amber-200 bg-amber-50 text-amber-800"
                              }`}
                            >
                              <span className="block text-[9px] font-bold uppercase tracking-wide">
                                You (agent)
                              </span>
                              <span className="flex items-center gap-1 font-bold">
                                {alreadySigned ? (
                                  <>
                                    <CheckCircle2 className="h-3 w-3" /> Signed
                                  </>
                                ) : (
                                  <>
                                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                                    Not yet signed
                                  </>
                                )}
                              </span>
                            </div>
                          </div>

                          {!alreadySigned ? (
                            <div className="mt-3 space-y-3">
                              {/* Agreement checkbox — the gate */}
                              <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-blue-200 bg-white p-2.5 text-[11px] leading-relaxed text-slate-700 transition hover:border-blue-400">
                                <input
                                  type="checkbox"
                                  checked={agreed}
                                  onChange={(e) =>
                                    setAgreedTerms((prev) => ({
                                      ...prev,
                                      [job._id]: e.target.checked,
                                    }))
                                  }
                                  className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-blue-600"
                                />
                                <span>
                                  I have <strong>read all terms above</strong>{" "}
                                  and agree they are written under the
                                  prevailing <strong>government commerce
                                  code</strong>. I accept the damage liability
                                  ({job.contractTerms?.agentLiabilityPercent}%)
                                  and the unreachable-receiver contingency
                                  ({job.contractTerms?.unreachablePlan}) as
                                  legally binding on me as the carrier.
                                </span>
                              </label>

                              {/* Full-name input */}
                              <div>
                                <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-500">
                                  Full legal name (e-signature)
                                </label>
                                <input
                                  value={signatureName[job._id] || ""}
                                  onChange={(e) =>
                                    setSignatureName((prev) => ({
                                      ...prev,
                                      [job._id]: e.target.value,
                                    }))
                                  }
                                  placeholder="e.g. Abel Tesfaye Bekele"
                                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-500"
                                />
                              </div>

                              {/* Sign button — gated by checkbox + name */}
                              <button
                                type="button"
                                onClick={() => handleSignContract(job)}
                                disabled={!canSign || signingJobId === job._id}
                                title={
                                  !agreed
                                    ? "Tick the agreement box first."
                                    : typedName.length < 2
                                    ? "Type your full legal name to sign."
                                    : ""
                                }
                                className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-xs font-black uppercase tracking-wider transition-all ${
                                  canSign
                                    ? "bg-blue-600 text-white shadow-md hover:bg-blue-700 active:scale-[0.98]"
                                    : "cursor-not-allowed bg-slate-200 text-slate-400"
                                } disabled:opacity-70`}
                              >
                                {signingJobId === job._id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <PenLine className="h-4 w-4" />
                                )}
                                {signingJobId === job._id
                                  ? "Signing…"
                                  : "Sign Contract"}
                              </button>
                              {!canSign && (
                                <p className="text-center text-[10px] font-bold text-amber-700">
                                  {!agreed
                                    ? "✋ Tick the agreement above to enable signing."
                                    : "✏️ Type your full legal name to enable signing."}
                                </p>
                              )}
                            </div>
                          ) : (
                            <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-bold text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              You've signed —{" "}
                              {job.contractSignedByPoster
                                ? "contract fully executed."
                                : "waiting for the poster's signature."}
                            </div>
                          )}
                        </div>
                      );
                    })()
                  ) : (
                    <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 p-3 text-[11px] text-slate-500">
                      The bilateral agreement will appear here once your bid
                      is accepted.
                    </div>
                  )}

                  <div className="border-t border-gray-100/80 pt-4">
                    <div className="flex items-center justify-between pb-3">
                      <h5 className="text-xs font-bold text-gray-800 uppercase tracking-widest">
                        Update Shipment Status
                      </h5>
                      {bothSigned ? (
                        <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                          Bilateral Legals Signed ✓
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded inline-flex items-center gap-1">
                          <Lock className="h-3 w-3" /> Awaiting both signatures
                        </span>
                      )}
                    </div>

                    {/* Per spec: transit buttons are locked until BOTH parties sign. */}
                    <fieldset
                      disabled={!bothSigned}
                      className={`${bothSigned ? "" : "opacity-50"}`}
                      title={
                        bothSigned
                          ? ""
                          : "Both parties must sign the contract before pickup."
                      }
                    >
                      <div className="grid grid-cols-2 gap-2">
                        <StatusButton
                          active={job.status === "accepted"}
                          done={["picked_up", "in_transit", "out_for_delivery", "delivered"].includes(job.status)}
                          loading={logLoading && updatingLogJobId === job._id}
                          onClick={() =>
                            handleUpdateStatus(
                              job._id,
                              "picked_up",
                              "Cargo packages loaded.",
                              job.pickupLocation?.address
                            )
                          }
                          label="📦 Pick Up Cargo"
                          disabledByState={job.status !== "accepted"}
                        />
                        <StatusButton
                          active={job.status === "picked_up"}
                          done={["in_transit", "out_for_delivery", "delivered"].includes(job.status)}
                          loading={logLoading && updatingLogJobId === job._id}
                          onClick={() =>
                            handleUpdateStatus(
                              job._id,
                              "in_transit",
                              "Truck moving en-route.",
                              "On Route"
                            )
                          }
                          label="🚚 En Route"
                          disabledByState={job.status !== "picked_up"}
                        />
                        <StatusButton
                          active={job.status === "in_transit"}
                          done={["out_for_delivery", "delivered"].includes(job.status)}
                          loading={logLoading && updatingLogJobId === job._id}
                          onClick={() =>
                            handleUpdateStatus(
                              job._id,
                              "out_for_delivery",
                              "Arrived in destination city.",
                              job.deliveryLocation?.address
                            )
                          }
                          label="🏘️ Out for Delivery"
                          disabledByState={job.status !== "in_transit"}
                        />
                        <StatusButton
                          active={job.status === "out_for_delivery"}
                          done={job.status === "delivered"}
                          loading={logLoading && updatingLogJobId === job._id}
                          onClick={() =>
                            handleUpdateStatus(
                              job._id,
                              "delivered",
                              "Mission successful.",
                              job.deliveryLocation?.address
                            )
                          }
                          label="🤝 Confirm Delivered"
                          tone="emerald"
                          disabledByState={job.status !== "out_for_delivery"}
                        />
                      </div>
                    </fieldset>
                  </div>
                </div>
              );
            })}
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
              onChange={(e) =>
                setFilters((f) => ({ ...f, serviceArea: e.target.value }))
              }
              placeholder="e.g. Addis Ababa"
              className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase text-slate-400">
              Vehicle
            </label>
            <select
              value={filters.vehicleType}
              onChange={(e) =>
                setFilters((f) => ({ ...f, vehicleType: e.target.value }))
              }
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
            >
              <option value="">Any</option>
              {["motorcycle", "bicycle", "car", "van", "truck"].map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase text-slate-400">
              Risk
            </label>
            <select
              value={filters.riskLevel}
              onChange={(e) =>
                setFilters((f) => ({ ...f, riskLevel: e.target.value }))
              }
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
            >
              <option value="">Any</option>
              {["low", "medium", "high"].map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
          >
            Filter
          </button>
          <button
            type="button"
            onClick={clearFilters}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
          >
            Clear
          </button>
        </form>

        <div className="space-y-4">
          {!availableJobs || availableJobs.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center">
              <Globe className="mx-auto h-8 w-8 text-slate-300" />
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
              const snap = job.orderSnapshot;
              const heroImage = snap?.items?.find((i) => i.image)?.image;
              const isOrderLinked = job.jobType === "order_delivery";
              const isFresh =
                job.postedAt &&
                Date.now() - new Date(job.postedAt).getTime() < FRESH_WINDOW_MS;
              const bidCount = (job.applicants || []).length;
              const isApplied = appliedJobIds.has(job._id);

              return (
                <div
                  key={job._id}
                  data-job-id={job._id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setDetailJob(job)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setDetailJob(job);
                    }
                  }}
                  className={[
                    "relative rounded-3xl border p-5 shadow-sm space-y-4 cursor-pointer",
                    "transition-all duration-300 ease-out animate-card-pop-in",
                    "hover:-translate-y-0.5 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-500",
                    isApplied
                      ? "bg-emerald-50/40 border-emerald-200 hover:border-emerald-300"
                      : "bg-white border-gray-100 hover:border-blue-300",
                    isFresh && !isApplied ? "animate-fresh-ring" : "",
                  ].join(" ")}
                >
                  {/* Top-right floating status pill — replaces inline noise */}
                  {isApplied && (
                    <div className="absolute -top-2 -right-2 z-10 flex items-center gap-1 rounded-full bg-emerald-500 px-3 py-1 text-[10px] font-black uppercase tracking-wide text-white shadow-md animate-success-pop">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Applied
                    </div>
                  )}

                  <div className="flex gap-3">
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                      {heroImage ? (
                        <img
                          src={heroImage}
                          alt={job.itemTitle}
                          className="h-full w-full object-cover transition-transform duration-500 ease-out hover:scale-110"
                        />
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
                        <span
                          data-bid-pill
                          title={`${bidCount} agent${bidCount === 1 ? "" : "s"} already applied`}
                          className={`inline-flex items-center gap-0.5 rounded px-2 py-0.5 text-[10px] font-bold transition-colors ${
                            bidCount > 0
                              ? "bg-slate-100 text-slate-700"
                              : "bg-slate-50 text-slate-400"
                          }`}
                        >
                          <Users className="h-3 w-3" /> {bidCount} bid
                          {bidCount === 1 ? "" : "s"}
                        </span>
                        {snap?.itemCount > 0 && (
                          <span className="text-[10px] font-mono text-slate-500">
                            {snap.itemCount} item{snap.itemCount === 1 ? "" : "s"}
                          </span>
                        )}
                      </div>
                      <h4 className="font-display font-bold text-gray-900 text-base mt-1 truncate">
                        {job.itemTitle}
                      </h4>
                      <p className="mt-0.5 text-[11px] font-bold text-gray-500">
                        {job.pickupLocation?.address?.split(",")[0] || "Origin"} →{" "}
                        {job.deliveryLocation?.address?.split(",")[0] || "Destination"}
                        {snap?.buyerName && (
                          <span className="ml-2 text-slate-400">
                            · buyer {snap.buyerName}
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-[10px] uppercase text-gray-400 font-bold block">
                        Payout
                      </span>
                      <span className="text-sm font-black text-emerald-700">
                        {job.payout} ETB
                      </span>
                    </div>
                  </div>

                  {snap?.items?.length > 1 && (
                    <div className="flex gap-1">
                      {snap.items.slice(0, 6).map((it, idx) => (
                        <div
                          key={`${it.productId}-${idx}`}
                          className="h-10 w-10 overflow-hidden rounded border border-slate-150 bg-slate-50"
                        >
                          {it.image ? (
                            <img
                              src={it.image}
                              alt={it.title}
                              className="h-full w-full object-cover"
                            />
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
                      <span className="font-bold text-gray-400 block text-[9px] uppercase">
                        Specified Delivery limits
                      </span>
                      <span className="font-semibold text-gray-800">
                        {job.estimatedDays} Days Duration
                      </span>
                    </div>
                    <div>
                      <span className="font-bold text-gray-400 block text-[9px] uppercase">
                        Damage policy rate
                      </span>
                      <span className="font-black text-orange-950">
                        {job.contractTerms?.agentLiabilityPercent}% penalty
                      </span>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <span className="font-bold text-gray-400 block text-[9px] uppercase">
                        Required Recipient backup
                      </span>
                      <span className="font-medium text-amber-900 line-clamp-1">
                        {job.contractTerms?.unreachablePlan}
                      </span>
                    </div>
                  </div>

                  <div className="flex justify-between items-center pt-3 border-t border-gray-100">
                    <span className="text-[10px] text-gray-500">
                      Payment Escrow:{" "}
                      <strong>
                        {job.payoutMethod?.toUpperCase() || "—"}
                      </strong>
                    </span>
                    {isApplied ? (
                      <span
                        className="inline-flex items-center gap-1.5 rounded-xl border-2 border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-black uppercase tracking-wider text-emerald-700"
                        title="Your bid is in. The poster will review and respond."
                      >
                        <CheckCircle2 className="h-4 w-4" /> Bid Submitted
                      </span>
                    ) : (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenBidModal(job._id);
                        }}
                        className="group bg-yellow-500 hover:bg-yellow-600 active:scale-95 font-bold px-4 py-2 text-brand-dark rounded-xl text-xs transition-all duration-200 shadow hover:shadow-lg flex items-center gap-1"
                      >
                        Apply for Carriage
                        <ChevronRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* DETAIL MODAL */}
      {detailJob && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200"
          onClick={() => setDetailJob(null)}
        >
          <div
            className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl animate-card-pop-in"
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

            {detailJob.orderSnapshot?.items?.length > 0 && (
              <div className="mt-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Parcel contents ({detailJob.orderSnapshot.itemCount} item
                  {detailJob.orderSnapshot.itemCount === 1 ? "" : "s"})
                </p>
                <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {detailJob.orderSnapshot.items.map((it, idx) => (
                    <div
                      key={`${it.productId}-${idx}`}
                      className="rounded-xl border border-slate-200 bg-white p-2"
                    >
                      <div className="h-24 w-full overflow-hidden rounded-lg bg-slate-50">
                        {it.image ? (
                          <img
                            src={it.image}
                            alt={it.title}
                            className="h-full w-full object-cover"
                          />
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
                <p className="text-[10px] font-bold uppercase text-slate-400 pt-1">
                  Transit Limit
                </p>
                <p className="font-semibold text-slate-700">
                  {detailJob.estimatedDays} day
                  {detailJob.estimatedDays === 1 ? "" : "s"}
                </p>
                <p className="text-[10px] font-bold uppercase text-slate-400 pt-1">Payout</p>
                <p className="font-black text-emerald-700">
                  {detailJob.payout} ETB · {detailJob.payoutMethod?.toUpperCase()}
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-amber-100 bg-amber-50/60 p-3 text-xs space-y-2">
              <p className="text-[10px] font-bold uppercase text-amber-700">Contract terms</p>
              <p className="text-slate-700">
                <span className="font-bold">Damage liability:</span>{" "}
                <span className="text-orange-900 font-black">
                  {detailJob.contractTerms?.agentLiabilityPercent}%
                </span>{" "}
                on the courier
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
              {appliedJobIds.has(detailJob._id) ? (
                <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-black uppercase text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" /> Already Applied
                </span>
              ) : (
                <button
                  onClick={() => {
                    const id = detailJob._id;
                    setDetailJob(null);
                    handleOpenBidModal(id);
                  }}
                  className="flex items-center gap-1 rounded-xl bg-yellow-500 px-4 py-2 text-xs font-bold text-brand-dark hover:bg-yellow-600 active:scale-95 transition-transform"
                >
                  Apply for Carriage <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* BID MODAL */}
      {biddingJobId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 border border-gray-100 max-w-md w-full shadow-2xl text-left relative overflow-hidden animate-card-pop-in">
            {/* Success overlay — slides over the form once the bid lands */}
            {bidSuccess && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-white">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 animate-success-pop">
                  <CheckCircle2 className="h-12 w-12 text-emerald-600" />
                </div>
                <p className="font-display text-lg font-extrabold text-slate-900">
                  Bid submitted
                </p>
                <p className="text-center text-xs text-slate-500 px-6">
                  The poster has been notified. You'll see this job move to
                  "Carrier Engagements" the moment they accept.
                </p>
              </div>
            )}

            <h3 className="font-display font-extrabold text-gray-900 text-lg">
              Apply for Dispatch Order
            </h3>
            <p className="text-[11px] text-gray-400 mt-1">
              Submit proposal quote and state acceptance of liability rules.
            </p>

            <form onSubmit={handleSubmitBidForm} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                  Your Carriage Service Bid Fee (ETB)
                </label>
                <input
                  type="number"
                  min="1"
                  className="w-full p-2.5 border rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-yellow-400"
                  required
                  value={bidPrice}
                  onChange={(e) => setBidPrice(Number(e.target.value))}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                  Courier Proposal Detail
                </label>
                <textarea
                  rows={4}
                  className="w-full text-xs p-2.5 border rounded-xl text-gray-700 focus:outline-none focus:ring-2 focus:ring-yellow-400"
                  placeholder="Describe your experience transporting fragile materials in your vehicle..."
                  value={bidProposal}
                  onChange={(e) => setBidProposal(e.target.value)}
                />
              </div>

              <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl text-[10px] flex items-start gap-1.5 font-sans border border-emerald-100">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  By submitting this application, you conform strictly to the
                  automatic contract terms and specified crash damage liability
                  reimbursement % on the job post.
                </span>
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setBiddingJobId(null)}
                  disabled={bidLoading}
                  className="px-4 py-2 border rounded-xl text-xs font-bold font-sans disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bidLoading}
                  className="px-4 py-2 bg-yellow-500 hover:bg-yellow-600 active:scale-95 text-brand-dark rounded-xl text-xs font-bold flex items-center gap-1 shadow disabled:opacity-60 transition-transform"
                >
                  {bidLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Sending…
                    </>
                  ) : (
                    "Submit Application Proposal"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Small presentational helper ──────────────────────────────────────────
   StatusButton renders each step of the transit chain with a clear visual
   for its position in the lifecycle:
     • done            — checkmark, muted
     • active (now)    — bright tone (default amber, emerald for "delivered")
     • disabledByState — greyed out (it's not this button's turn yet)
   This is what gives the agent a sense of "I'm here, this is what's next"
   instead of four equal-weight buttons. */
function StatusButton({
  label,
  onClick,
  loading,
  active,
  done,
  disabledByState,
  tone = "amber",
}) {
  const base =
    "py-1.5 px-2 border rounded-lg text-left text-[11px] font-bold transition-all duration-200 inline-flex items-center justify-between gap-1";
  let classes;
  if (done) {
    classes = "bg-emerald-50 border-emerald-200 text-emerald-700";
  } else if (active) {
    classes =
      tone === "emerald"
        ? "bg-emerald-500 text-white border-emerald-600 hover:bg-emerald-600 shadow-md ring-2 ring-emerald-200 animate-fresh-ring"
        : "bg-amber-400 text-amber-950 border-amber-500 hover:bg-amber-500 shadow-md ring-2 ring-amber-200";
  } else {
    classes = "bg-gray-100 border-gray-200 text-gray-500 hover:bg-gray-200";
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading || done || disabledByState}
      className={`${base} ${classes} disabled:cursor-not-allowed`}
    >
      <span className="truncate">{label}</span>
      {done && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
      {loading && <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />}
    </button>
  );
}
