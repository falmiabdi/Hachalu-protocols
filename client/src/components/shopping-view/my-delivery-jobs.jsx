import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchMyPostedJobs,
  fetchJobDetails,
  selectAgentForJob,
  signContract,
  fetchAvailableAgents,
  inviteAgent,
} from "@/store/delivery/tracking-slice";
import PostDeliveryJob from "./post-delivery-job";
import { Plus, CheckCircle, Clock, Truck, Shield, FileCheck, Loader2, PenLine, UserPlus, Star, X, ShieldCheck } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { ChatDialog } from "@/components/common/chat-panel";
import VerifiedBadge from "@/components/common/verified-badge";
import { RatingPanel } from "@/components/common/feedback-widgets";

export default function MyDeliveryJobs() {
  const dispatch = useDispatch();
  const { toast } = useToast();
  const { myPostedJobs, jobDetails, isLoading, availableAgents } = useSelector(state => state.deliveryTracking);

  const [showPostingForm, setShowPostingForm] = useState(false);
  const [activeJobId, setActiveJobId] = useState(null);
  const [artisanSignatureName, setArtisanSignatureName] = useState("");
  // Required gov-terms acknowledgement — must be ticked before Sign unlocks.
  const [artisanAgreed, setArtisanAgreed] = useState(false);
  const [signingLoading, setSigningLoading] = useState(false);
  const [generatingContract, setGeneratingContract] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [invitingId, setInvitingId] = useState(null);

  useEffect(() => {
    dispatch(fetchMyPostedJobs());
  }, [dispatch]);

  useEffect(() => {
    if (activeJobId) {
      dispatch(fetchJobDetails(activeJobId));
      // New job context → reset the acknowledgement gate so the seller
      // can't accidentally carry a previous job's "I agree" tick over.
      setArtisanAgreed(false);
      setArtisanSignatureName("");
    }
  }, [activeJobId, dispatch]);

  const handleJobClick = (jobId) => {
    setActiveJobId(jobId);
    setShowPostingForm(false);
  };

  const handlePostSuccess = () => {
    setShowPostingForm(false);
    dispatch(fetchMyPostedJobs());
  };

  const handleSignContract = async () => {
    setSigningLoading(true);
    try {
      await dispatch(
        signContract({
          jobId: activeJobId,
          signature: artisanSignatureName || undefined,
        })
      ).unwrap();
      toast({ title: "Contract signed." });
      dispatch(fetchJobDetails(activeJobId));
    } catch (err) {
      toast({
        title: "Failed to sign",
        variant: "destructive",
        description: err.message,
      });
    } finally {
      setSigningLoading(false);
    }
  };

  const openInviteModal = () => {
    setInviteOpen(true);
    dispatch(fetchAvailableAgents());
  };

  const handleInvite = async (agentId) => {
    setInvitingId(agentId);
    try {
      await dispatch(inviteAgent({ jobId: activeJobId, agentId })).unwrap();
      toast({ title: "Agent invited! Contract generated." });
      setInviteOpen(false);
      dispatch(fetchJobDetails(activeJobId));
      dispatch(fetchMyPostedJobs());
    } catch (err) {
      toast({ title: "Failed to invite agent", variant: "destructive", description: err.message });
    } finally {
      setInvitingId(null);
    }
  };

  const handleAcceptBid = async (app) => {
    setGeneratingContract(true);
    try {
      const stamp = `SIG-ARTISAN-[AUTO]-TIME-${new Date().toLocaleDateString()}`;
      // app.agentId arrives populated as a User document ({_id, userName, ...})
      // because getJobDetails populates it. The server expects the bare id —
      // sending the whole object would JSON-serialize to {…} and break the
      // applicant lookup (it used to silently 400 with "Agent has not applied").
      const rawAgentId = app.agentId?._id || app.agentId;
      await dispatch(selectAgentForJob({
        jobId: activeJobId,
        agentId: rawAgentId,
        proposedPrice: app.proposedPrice,
        artisanSignature: stamp
      })).unwrap();
      toast({ title: "Bid Accepted! Contract Generated." });
      dispatch(fetchJobDetails(activeJobId));
      dispatch(fetchMyPostedJobs());
    } catch (err) {
      toast({ title: "Failed to accept bid", variant: "destructive", description: err?.message || err?.payload?.message });
    } finally {
      setGeneratingContract(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 text-left">
      {/* LEFT COLUMN: Post list */}
      <div className="lg:col-span-4 space-y-6">
        <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div>
            <h3 className="font-sans font-bold text-slate-800 text-sm">Your Cargo Shipments</h3>
            <p className="text-[11px] text-slate-400">Total: {myPostedJobs?.length || 0} dispatches</p>
          </div>
          <button
            onClick={() => setShowPostingForm(true)}
            className="p-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-white transition-all flex items-center justify-center font-medium text-xs gap-1.5 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            Post Dispatch
          </button>
        </div>

        <div className="space-y-3 max-h-[600px] overflow-y-auto">
          {myPostedJobs?.map(job => {
            const isCurrentlySelected = job._id === activeJobId && !showPostingForm;
            return (
              <div
                key={job._id}
                onClick={() => handleJobClick(job._id)}
                className={`p-4 rounded-xl cursor-pointer transition-all border ${
                  isCurrentlySelected
                    ? "bg-white text-slate-900 border-blue-500 shadow-sm ring-1 ring-blue-500"
                    : "bg-white border-slate-200 text-slate-800 hover:border-slate-355 hover:border-slate-300"
                }`}
              >
                <div className="flex justify-between items-start gap-2">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                    isCurrentlySelected ? "bg-blue-50 text-blue-600 border border-blue-105" : "bg-slate-100 text-slate-650"
                  }`}>
                    {job.itemType}
                  </span>
                  <span className={`text-[10px] uppercase font-bold tracking-wide px-2 py-0.5 rounded ${
                    job.status === "delivered" ? "bg-emerald-50 text-emerald-700" :
                    job.status === "signed" || job.status === "in_transit" ? "bg-blue-50 text-blue-700" :
                    "bg-slate-100 text-slate-700"
                  }`}>
                    {job.status.replace("_", " ")}
                  </span>
                </div>
                <h4 className="font-sans font-bold text-sm mt-3 text-slate-800 line-clamp-1">{job.itemTitle}</h4>
                <p className="text-xs mt-1 text-slate-500">Route: {job.pickupLocation?.address?.split(",")[0]} → {job.deliveryLocation?.address?.split(",")[0]}</p>
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-dashed border-slate-100">
                  <span className="text-[10px] font-mono text-slate-400">Est: {job.estimatedDays} Days</span>
                  <span className="text-[10px] font-mono text-blue-650 font-bold">Liability: {job.agentLiabilityPercent}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* RIGHT COLUMN: Posting Form OR Job Detail */}
      <div className="lg:col-span-8">
        {showPostingForm ? (
          <PostDeliveryJob onClose={() => setShowPostingForm(false)} onSuccess={handlePostSuccess} />
        ) : jobDetails ? (
          <div className="bg-white rounded-xl border border-slate-200 p-6 md:p-8 shadow-sm">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-4 border-b border-slate-150 mb-6 gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded uppercase bg-blue-50 text-blue-600 border border-blue-105">
                    {jobDetails.itemType}
                  </span>
                </div>
                <h2 className="font-sans font-bold text-xl text-slate-800 mt-1.5">{jobDetails.itemTitle}</h2>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-400">Gateway:</span>
                <span className="text-xs font-bold text-slate-700 bg-slate-50 border border-slate-200 px-3 py-1 rounded-lg uppercase">
                  💰 {jobDetails.paymentMethod} escrow
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-150">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Transit Path</div>
                <div className="text-xs font-bold text-slate-700 mt-1">{jobDetails.pickupLocation?.address}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">Destined to {jobDetails.deliveryLocation?.address}</div>
              </div>
              <div className="p-4 bg-blue-50/30 rounded-xl border border-blue-100">
                <div className="text-[10px] font-bold text-blue-600 uppercase">Damage Responsibility</div>
                <div className="text-xs font-bold text-blue-700 mt-1">{jobDetails.agentLiabilityPercent}% Agent Liability</div>
                <div className="text-[11px] text-blue-600/80 mt-0.5">Payback on crash/water incidents</div>
              </div>
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-150">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Delivery Window</div>
                <div className="text-xs font-bold text-slate-700 mt-1">{jobDetails.estimatedDays} Maximum Days</div>
              </div>
            </div>

            {jobDetails.status === "posted" && (
              <div className="p-6 border border-dashed border-slate-200 rounded-xl text-center bg-slate-50/40">
                <div className="inline-block p-3 text-blue-600 rounded-full animate-pulse mb-3">
                  <Clock className="w-5 h-5" />
                </div>
                <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wide">Awaiting Couriers & Cargo Bids</h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 leading-relaxed">
                  Your dispatch task is published to StarGebeya's regional logistics network.
                </p>
                <button
                  onClick={openInviteModal}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Invite a specific agent
                </button>
              </div>
            )}

            {(jobDetails.status === "posted" || jobDetails.status === "applied") && jobDetails.applicants && jobDetails.applicants.length > 0 && (
              <div className="mt-6">
                <h3 className="font-sans font-bold text-slate-800 text-sm mb-4">
                  Applicants Delivery Submissions ({jobDetails.applicants.length})
                </h3>
                <div className="space-y-4">
                  {jobDetails.applicants.map(app => (
                    <div key={app._id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-3">
                          <Truck className="w-5 h-5 text-blue-600" />
                          <div>
                            <h4 className="font-bold text-slate-800 text-sm">{app.agentId?.userName || "Agent"}</h4>
                            <div className="text-[10px] text-slate-500 font-mono mt-1">Bid: {app.proposedPrice} ETB</div>
                          </div>
                        </div>
                        <button
                          onClick={() => handleAcceptBid(app)}
                          disabled={generatingContract}
                          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-white font-medium text-xs transition flex items-center justify-center gap-1"
                        >
                          {generatingContract ? <Loader2 className="w-3 h-3 animate-spin" /> : "Accept Bid & Escrow Fund"}
                        </button>
                      </div>
                      <p className="text-xs text-slate-500 bg-slate-50 p-3 rounded-lg mt-4 italic">"{app.message}"</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {jobDetails.contractContent && (
              <div className="mt-6 bg-slate-50 border border-slate-200 rounded-xl p-6">
                <div className="flex items-center justify-between pb-3 border-b border-slate-150 mb-4">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5 uppercase font-sans">
                    <FileCheck className="w-4 h-4 text-blue-600" /> Active Bilateral Transit Agreement
                  </span>
                </div>
                <div className="bg-white border border-slate-200 p-4 rounded-lg max-h-[200px] overflow-y-auto text-xs text-slate-650 leading-relaxed font-mono whitespace-pre-wrap">
                  {jobDetails.contractContent}
                </div>
                <div className="mt-4 flex gap-4">
                  <div className="flex-1 text-[10px] p-2 bg-white border border-slate-200 rounded">
                    <strong>Artisan Signature:</strong> {jobDetails.signatures?.posterSignature || "Pending..."}
                  </div>
                  <div className="flex-1 text-[10px] p-2 bg-white border border-slate-200 rounded">
                    <strong>Agent Signature:</strong> {jobDetails.signatures?.agentSignature || "Pending..."}
                  </div>
                </div>

                {/* Poster signing + live chat with the assigned agent */}
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  {!jobDetails.contractSignedByPoster ? (
                    <>
                      <input
                        value={artisanSignatureName}
                        onChange={(e) => setArtisanSignatureName(e.target.value)}
                        placeholder="Type your full name to sign"
                        className="flex-1 min-w-[180px] rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-500"
                      />
                      <button
                        onClick={handleSignContract}
                        disabled={signingLoading}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-white font-bold text-xs flex items-center gap-1.5 disabled:opacity-60"
                      >
                        {signingLoading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <PenLine className="w-3.5 h-3.5" />
                        )}
                        Sign Contract
                      </button>
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                      <CheckCircle className="w-4 h-4" /> You have signed
                    </span>
                  )}
                  {jobDetails.selectedAgentId && (
                    // The seller (poster) contacting the assigned agent on a
                    // signed job MUST use the job context. The order context
                    // also includes the buyer as a participant, so any note
                    // the seller intends for the agent ("running late",
                    // "use side entrance") would land in the buyer's order
                    // chat instead of the agent's. The job context's
                    // participant set is {poster, agent} — exactly the
                    // 1:1 channel this button promises.
                    <ChatDialog
                      context={{ context: "job", jobId: jobDetails._id }}
                      label="Message agent"
                    />
                  )}
                </div>
              </div>
            )}
            
            {/* Live state pill — surfaces the new awaiting/closed states
                so the seller knows whether escrow is still in transit. */}
            {jobDetails.status === "awaiting_buyer_confirmation" && (
              <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-700">
                Awaiting buyer confirmation — escrow releases the moment the buyer signs.
              </div>
            )}
            {jobDetails.status === "closed" && (
              <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                Buyer confirmed receipt · escrow released.
              </div>
            )}

            {/* Seller-side rating widget — only meaningful for jobs tied
                to an order (jobType === "order_delivery"), since direct
                jobs have no buyer/agent feedback loop. */}
            {jobDetails.status === "closed" &&
              jobDetails.jobType === "order_delivery" &&
              jobDetails.orderRef &&
              jobDetails.subOrderRef && (
                <div className="mt-4">
                  <RatingPanel
                    orderId={jobDetails.orderRef}
                    subOrderId={jobDetails.subOrderRef}
                    title="Rate the buyer and the delivery agent"
                  />
                </div>
              )}

            {/* Delivery proof uploaded by the agent */}
            {jobDetails.deliveryProof && (
              <div className="mt-6">
                <h3 className="mb-3 font-sans text-sm font-bold uppercase tracking-wide text-slate-800">
                  Proof of Delivery
                </h3>
                <img
                  src={jobDetails.deliveryProof}
                  alt="Delivery proof"
                  className="max-h-64 rounded-xl border border-slate-200 object-cover"
                />
              </div>
            )}

            {/* Display tracking logs if any */}
            {jobDetails.trackingLogs && jobDetails.trackingLogs.length > 0 && (
              <div className="mt-6">
                <h3 className="font-sans font-bold text-slate-800 text-sm uppercase tracking-wide mb-4">Transit Logs</h3>
                <div className="relative border-l-2 border-slate-100 pl-4 space-y-4">
                  {jobDetails.trackingLogs.map((log, idx) => (
                    <div key={idx} className="relative">
                      <div className="absolute -left-[21px] top-1 w-2 h-2 bg-blue-500 rounded-full"></div>
                      <div className="text-xs font-bold text-slate-800">{log.status}</div>
                      <div className="text-[10px] text-slate-500">{new Date(log.timestamp).toLocaleString()} - {log.location}</div>
                      <div className="text-xs text-slate-600 mt-1">{log.note}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-400 font-medium text-xs">
            Select a job or create a new dispatch.
          </div>
        )}
      </div>

      {/* Invite a specific agent modal */}
      {inviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3">
              <div>
                <h3 className="font-bold text-slate-900">Invite a Delivery Agent</h3>
                <p className="text-[11px] text-slate-400">
                  Send a direct contract to a specific agent — no bidding required.
                </p>
              </div>
              <button onClick={() => setInviteOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="max-h-[60vh] space-y-2 overflow-y-auto">
              {(!availableAgents || availableAgents.length === 0) ? (
                <p className="py-8 text-center text-xs text-slate-400">
                  No delivery agents available right now.
                </p>
              ) : (
                availableAgents.map((agent) => (
                  <div
                    key={agent._id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="rounded-full bg-blue-50 p-2 text-blue-600">
                        <Truck className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-bold text-slate-800">{agent.userName}</span>
                          {agent.isVerified && <VerifiedBadge size="sm" showLabel={false} />}
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500">
                          <span className="inline-flex items-center gap-0.5">
                            <Star className="h-3 w-3 text-amber-500" />
                            {(agent.rating || 0).toFixed(1)}
                          </span>
                          <span>· {agent.completedJobs || 0} jobs</span>
                          {agent.vehicleType && <span>· {agent.vehicleType}</span>}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleInvite(agent._id)}
                      disabled={invitingId === agent._id}
                      className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                      {invitingId === agent._id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <UserPlus className="h-3.5 w-3.5" />
                      )}
                      Invite
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
