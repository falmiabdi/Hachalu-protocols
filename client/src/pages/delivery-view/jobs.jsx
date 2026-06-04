import React from "react";
import JobMarketplace from "@/components/delivery-view/job-marketplace";

function DeliveryJobsPage() {
  return (
    <div className="p-4 md:p-8 animate-fade-in">
      <div className="mb-6 space-y-2">
        <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-4xl">
          Delivery Marketplace
        </h1>
        <p className="text-sm text-slate-500">
          Browse open dispatches, apply with bids, and manage your active transit contracts.
        </p>
      </div>

      <JobMarketplace />
    </div>
  );
}

export default DeliveryJobsPage;
