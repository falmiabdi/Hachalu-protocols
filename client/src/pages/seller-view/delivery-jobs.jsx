import React from "react";
import MyDeliveryJobs from "@/components/shopping-view/my-delivery-jobs";

function SellerDeliveryJobs() {
  return (
    <div className="space-y-6 animate-fade-in p-4 md:p-8 text-left">
      <div className="pb-4 border-b border-gray-100">
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Delivery Job Management
        </h1>
        <p className="text-slate-500 font-semibold text-xs mt-1">
          Post cargo shipments, review courier bids, and manage logistics contracts.
        </p>
      </div>
      <MyDeliveryJobs />
    </div>
  );
}

export default SellerDeliveryJobs;
