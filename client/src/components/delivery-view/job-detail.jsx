import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import {
  AlertTriangle,
  BadgeCheck,
  Clock,
  FileCheck2,
  MapPin,
  Navigation,
  PackageCheck,
  ShieldCheck,
  Store,
  Truck,
} from "lucide-react";
import { useId } from "react";

const statusColorMap = {
  posted: "bg-blue-600 hover:bg-blue-600",
  accepted: "bg-slate-800 hover:bg-slate-800",
  in_transit: "bg-amber-600 hover:bg-amber-600",
  delivered: "bg-emerald-600 hover:bg-emerald-600",
  failed: "bg-red-600 hover:bg-red-600",
  disputed: "bg-purple-700 hover:bg-purple-700",
};

function formatCurrency(value) {
  return `ETB ${Number(value || 0).toLocaleString("en-US")}`;
}

function JobDetailPanel({ job, onApply, onPay, onRate }) {
  const descriptionId = useId();

  if (!job) return null;

  return (
    <DialogContent
      className="max-h-[92vh] overflow-y-auto p-0 sm:max-w-[960px]"
      descriptionId={descriptionId}
    >
      <div className="delivery-grid-bg border-b px-4 pb-5 pt-6 sm:px-6">
        <DialogHeader className="gap-3 text-left">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className={statusColorMap[job.status] || "bg-slate-800"}>
              {job.status.replace("_", " ")}
            </Badge>
            {job.insuranceCovered ? (
              <Badge variant="outline" className="border-emerald-200 text-emerald-700">
                <ShieldCheck className="mr-1 h-3.5 w-3.5" />
                insured
              </Badge>
            ) : null}
            <Badge variant="secondary">{job.vehicleType}</Badge>
          </div>
          <DialogTitle className="text-2xl font-black tracking-tight text-[#0f172a] sm:text-3xl">
            {job.title}
          </DialogTitle>
          <DialogDescription id={descriptionId} className="max-w-2xl text-sm leading-6">
            Delivery contract between {job.shopName} and a verified delivery agent for order #{job.orderId}.
          </DialogDescription>
        </DialogHeader>
      </div>

      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-4">
          <Card className="rounded-lg">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Route</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg border bg-slate-50 p-4">
                <div className="flex gap-3">
                  <Store className="mt-1 h-5 w-5 shrink-0 text-orange-600" />
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-500">Pickup</p>
                    <p className="text-sm font-semibold text-slate-900">{job.pickupAddress}</p>
                  </div>
                </div>
                <Separator className="my-4" />
                <div className="flex gap-3">
                  <MapPin className="mt-1 h-5 w-5 shrink-0 text-blue-600" />
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-500">Delivery</p>
                    <p className="text-sm font-semibold text-slate-900">{job.deliveryAddress}</p>
                  </div>
                </div>
              </div>

              <div className="delivery-map-shell">
                <div className="delivery-map-route" />
                <div className="delivery-map-pin left-[18%] top-[34%] bg-orange-600" />
                <div className="delivery-map-pin right-[20%] top-[56%] bg-blue-600" />
                <div className="absolute bottom-3 left-3 rounded-md bg-white/95 px-3 py-2 text-xs font-bold shadow">
                  {job.distanceKm} km route
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-lg">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Status Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-3">
                {job.timeline.map((event) => (
                  <li key={`${event.status}-${event.time}`} className="flex gap-3">
                    <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0f172a] text-white">
                      <PackageCheck className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold capitalize text-slate-900">
                        {event.status.replace("_", " ")}
                      </p>
                      <p className="text-xs text-slate-500">{event.time} - {event.note}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="rounded-lg">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Contract Terms</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">Agent payout</span>
                <span className="font-black">{formatCurrency(job.payout)}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">Estimated time</span>
                <span className="font-bold">{job.estimatedDays} days</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">Liability</span>
                <span className="font-bold capitalize">{job.damageLiability}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">Contract</span>
                <span className="flex items-center gap-1 font-bold">
                  <FileCheck2 className="h-4 w-4 text-emerald-600" />
                  {job.contractSigned ? "Signed" : "Pending"}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-lg">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Required Badges</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {job.requiredBadges.map((badge) => (
                <Badge key={badge} variant="outline" className="border-emerald-200 text-emerald-700">
                  <BadgeCheck className="mr-1 h-3.5 w-3.5" />
                  {badge}
                </Badge>
              ))}
            </CardContent>
          </Card>

          <Card className="rounded-lg">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Agent Fit</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3">
              <div className="rounded-md bg-slate-50 p-3">
                <Truck className="mb-2 h-4 w-4 text-slate-700" />
                <p className="text-xs text-slate-500">Vehicle</p>
                <p className="text-sm font-bold capitalize">{job.vehicleType}</p>
              </div>
              <div className="rounded-md bg-slate-50 p-3">
                <Clock className="mb-2 h-4 w-4 text-slate-700" />
                <p className="text-xs text-slate-500">Window</p>
                <p className="text-sm font-bold">{job.deliveryWindow}</p>
              </div>
              <div className="rounded-md bg-slate-50 p-3">
                <Navigation className="mb-2 h-4 w-4 text-slate-700" />
                <p className="text-xs text-slate-500">Service area</p>
                <p className="text-sm font-bold">{job.serviceArea}</p>
              </div>
              <div className="rounded-md bg-slate-50 p-3">
                <AlertTriangle className="mb-2 h-4 w-4 text-slate-700" />
                <p className="text-xs text-slate-500">Risk</p>
                <p className="text-sm font-bold">{job.riskLevel}</p>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-2 sm:grid-cols-3">
            <Button onClick={onApply} className="h-11">
              Apply
            </Button>
            <Button onClick={onPay} variant="outline" className="h-11">
              Pay
            </Button>
            <Button onClick={onRate} variant="secondary" className="h-11">
              Rate
            </Button>
          </div>
        </div>
      </div>
    </DialogContent>
  );
}

export default JobDetailPanel;
