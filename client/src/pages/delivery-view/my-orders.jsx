import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchMyContracts, updateJobStatus } from "@/store/delivery/tracking-slice";
import { CheckCircle2, Navigation } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/use-toast";
import { ChatDialog } from "@/components/common/chat-panel";

function DeliveryMyActiveOrders() {
  const dispatch = useDispatch();
  const { toast } = useToast();
  const { myContracts, isLoading } = useSelector((state) => state.deliveryTracking);

  useEffect(() => {
    dispatch(fetchMyContracts());
  }, [dispatch]);

  const handleUpdateStatus = async (jobId, status) => {
    try {
      await dispatch(
        updateJobStatus({
          jobId,
          status,
          currentLocation: "Transit Point, Addis Ababa",
          note: `Package marked as ${status.replace("_", " ")}.`,
        })
      ).unwrap();
      toast({ title: "Status Updated Successfully" });
      dispatch(fetchMyContracts());
    } catch (err) {
      toast({ title: "Failed to update status", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6 animate-fade-in p-4 md:p-8 text-left">
      <div className="pb-4 border-b border-gray-100">
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Active Contracts</h1>
        <p className="text-slate-500 font-semibold text-xs mt-1">Track, route, and update tracking events for packages you're delivering.</p>
      </div>

      {isLoading && (!myContracts || myContracts.length === 0) ? (
        <Skeleton className="h-64 bg-slate-100 rounded-xl" />
      ) : (
        <div className="space-y-4">
          {myContracts?.length > 0 ? myContracts.map((job) => (
            <Card
              key={job._id}
              className="overflow-hidden border border-slate-100 bg-white rounded-xl shadow-sm hover:shadow-md transition-all duration-300"
            >
              <CardContent className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
                    <Navigation className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-900">{job.itemTitle}</h3>
                    <p className="text-xs text-slate-500 font-medium mt-1">
                      Dest: {job.deliveryLocation?.address} • Status: <span className="text-amber-600 font-bold uppercase">{job.status.replace("_", " ")}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <ChatDialog
                    context={{ context: "job", jobId: job._id }}
                    label="Message poster"
                  />
                  {job.status !== "delivered" && (
                    <button
                      onClick={() => handleUpdateStatus(job._id, "delivered")}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-4 py-2.5 rounded-lg flex items-center gap-2 shadow transition-colors"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Confirm Delivery</span>
                    </button>
                  )}
                </div>
              </CardContent>
            </Card>
          )) : (
            <div className="bg-slate-50 border-dashed border border-slate-200 p-6 rounded-xl text-center text-slate-500 text-sm">
              No active contracts found. Please apply for jobs in the marketplace.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default DeliveryMyActiveOrders;
