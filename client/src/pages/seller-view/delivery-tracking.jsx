import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchMyPostedJobs } from "@/store/delivery/tracking-slice";
import { MapPin, Truck, Clock, CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function SellerDeliveryTracking() {
  const dispatch = useDispatch();
  const { myPostedJobs, isLoading } = useSelector(
    (state) => state.deliveryTracking
  );

  useEffect(() => {
    dispatch(fetchMyPostedJobs());
  }, [dispatch]);

  // Filter to only show jobs that have a selected agent (accepted/in-progress)
  const activeJobs = (myPostedJobs || []).filter(
    (job) => job.selectedAgentId && job.status !== "posted" && job.status !== "cancelled"
  );

  const getStatusColor = (status) => {
    switch (status) {
      case "accepted": return "bg-blue-50 text-blue-700 border-blue-200";
      case "picked_up": return "bg-amber-50 text-amber-700 border-amber-200";
      case "in_transit": return "bg-indigo-50 text-indigo-700 border-indigo-200";
      case "out_for_delivery": return "bg-purple-50 text-purple-700 border-purple-200";
      case "delivered": return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "failed": return "bg-red-50 text-red-700 border-red-200";
      case "disputed": return "bg-orange-50 text-orange-700 border-orange-200";
      default: return "bg-slate-50 text-slate-700 border-slate-200";
    }
  };

  return (
    <div className="space-y-6 animate-fade-in p-4 md:p-8 text-left">
      <div className="pb-4 border-b border-gray-100">
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Track Delivery Agents
        </h1>
        <p className="text-slate-500 font-semibold text-xs mt-1">
          Monitor the real-time status of your shipments and assigned agents.
        </p>
      </div>

      {isLoading && activeJobs.length === 0 ? (
        <div className="space-y-4">
          <Skeleton className="h-32 bg-slate-100 rounded-xl" />
          <Skeleton className="h-32 bg-slate-100 rounded-xl" />
        </div>
      ) : activeJobs.length === 0 ? (
        <div className="bg-slate-50 border-dashed border border-slate-200 p-8 rounded-xl text-center text-slate-500 text-sm">
          No active deliveries with assigned agents. Post a job and accept a courier bid to see tracking here.
        </div>
      ) : (
        <div className="space-y-4">
          {activeJobs.map((job) => (
            <Card
              key={job._id}
              className="overflow-hidden border border-slate-100 bg-white rounded-xl shadow-sm hover:shadow-md transition-all duration-300"
            >
              <CardContent className="p-6 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
                      <Truck className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-sm text-slate-900">{job.itemTitle}</h3>
                      <p className="text-xs text-slate-500 font-medium mt-1">
                        Agent: <strong>{job.selectedAgentId?.userName || "Assigned"}</strong>
                      </p>
                    </div>
                  </div>
                  <span className={`text-[10px] uppercase font-bold px-3 py-1 rounded-full border ${getStatusColor(job.status)}`}>
                    {job.status.replace("_", " ")}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl text-xs">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <div>
                      <span className="text-[9px] uppercase font-bold text-slate-400 block">From</span>
                      <span className="font-semibold text-slate-700">{job.pickupLocation?.address || "Origin"}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <div>
                      <span className="text-[9px] uppercase font-bold text-slate-400 block">To</span>
                      <span className="font-semibold text-slate-700">{job.deliveryLocation?.address || "Destination"}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <div>
                      <span className="text-[9px] uppercase font-bold text-slate-400 block">Est. Duration</span>
                      <span className="font-semibold text-slate-700">{job.estimatedDays} Day(s)</span>
                    </div>
                  </div>
                </div>

                {/* Tracking Timeline */}
                {job.trackingLogs && job.trackingLogs.length > 0 && (
                  <div className="pt-3 border-t border-slate-100">
                    <h4 className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-3">
                      Tracking Timeline
                    </h4>
                    <div className="relative border-l-2 border-slate-100 pl-4 space-y-3 max-h-[160px] overflow-y-auto">
                      {job.trackingLogs.slice().reverse().map((log, idx) => (
                        <div key={idx} className="relative">
                          <div className="absolute -left-[21px] top-1 w-2 h-2 bg-blue-500 rounded-full" />
                          <div className="text-[10px] font-bold text-slate-700 uppercase">
                            {log.status?.replace("_", " ")}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {new Date(log.timestamp).toLocaleString()} — {log.location || "—"}
                          </div>
                          <div className="text-[10px] text-slate-500 mt-0.5">{log.note}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default SellerDeliveryTracking;
