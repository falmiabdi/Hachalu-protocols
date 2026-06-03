import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import JobDetailPanel from "@/components/delivery-view/job-detail";
import {
  AcceptApplicationModal,
  BadgeManager,
  PaymentModal,
  RatingModal,
} from "@/components/delivery-view/delivery-actions";
import {
  BadgeCheck,
  BriefcaseBusiness,
  Clock,
  FileCheck2,
  MapPin,
  Search,
  ShieldCheck,
  Truck,
} from "lucide-react";

const deliveryJobs = [
  {
    id: "job-1007",
    orderId: "SG-24081",
    title: "Graduation suit delivery to Bole",
    shopName: "Addis Tailors",
    pickupAddress: "Addis Tailors, Churchill Ave, Addis Ababa",
    deliveryAddress: "Bole Atlas, Addis Ababa",
    serviceArea: "Addis Ababa",
    vehicleType: "motorcycle",
    status: "posted",
    estimatedDays: 1,
    deliveryWindow: "Today, 2 PM - 6 PM",
    payout: 650,
    distanceKm: 12.4,
    applications: 4,
    requiredBadges: ["identity", "vehicle", "license"],
    damageLiability: "shared",
    insuranceCovered: true,
    contractSigned: false,
    riskLevel: "Low",
    timeline: [
      { status: "posted", time: "09:12", note: "Seller posted job" },
      { status: "verification", time: "09:15", note: "Badge requirements checked" },
    ],
  },
  {
    id: "job-1011",
    orderId: "SG-24104",
    title: "Formal accessories pickup and COD delivery",
    shopName: "Habesha Fashion",
    pickupAddress: "Piassa Market, Addis Ababa",
    deliveryAddress: "CMC Michael, Addis Ababa",
    serviceArea: "Addis Ababa",
    vehicleType: "car",
    status: "accepted",
    estimatedDays: 2,
    deliveryWindow: "Tomorrow, 9 AM - 1 PM",
    payout: 920,
    distanceKm: 21.8,
    applications: 1,
    requiredBadges: ["identity", "vehicle", "license", "insurance"],
    damageLiability: "agent",
    insuranceCovered: true,
    contractSigned: true,
    riskLevel: "Medium",
    timeline: [
      { status: "posted", time: "Yesterday", note: "Seller posted job" },
      { status: "accepted", time: "10:20", note: "Agent accepted and contract signed" },
    ],
  },
  {
    id: "job-1018",
    orderId: "SG-24122",
    title: "Cross-city tuxedo package",
    shopName: "Yared Suits",
    pickupAddress: "Mexico Square, Addis Ababa",
    deliveryAddress: "Adama city center",
    serviceArea: "Adama",
    vehicleType: "truck",
    status: "in_transit",
    estimatedDays: 2,
    deliveryWindow: "48 hour SLA",
    payout: 1850,
    distanceKm: 93.5,
    applications: 7,
    requiredBadges: ["identity", "vehicle", "license", "insurance"],
    damageLiability: "seller",
    insuranceCovered: true,
    contractSigned: true,
    riskLevel: "High",
    timeline: [
      { status: "posted", time: "Mon", note: "Seller posted job" },
      { status: "accepted", time: "Tue", note: "Agent accepted" },
      { status: "in_transit", time: "Now", note: "Package left pickup hub" },
    ],
  },
];

const agentProfile = {
  name: "Abel Tesfaye",
  vehicle: "Motorcycle ET-4581",
  rating: "4.8",
  jobs: 128,
  badges: ["identity", "vehicle", "license", "insurance"],
};

function getStatusClass(status) {
  if (status === "posted") return "bg-blue-600 hover:bg-blue-600";
  if (status === "accepted") return "bg-slate-800 hover:bg-slate-800";
  if (status === "in_transit") return "bg-amber-600 hover:bg-amber-600";
  if (status === "delivered") return "bg-emerald-600 hover:bg-emerald-600";
  return "bg-slate-700 hover:bg-slate-700";
}

function DeliveryJobsPage() {
  const [status, setStatus] = useState("all");
  const [vehicle, setVehicle] = useState("all");
  const [query, setQuery] = useState("");
  const [selectedJob, setSelectedJob] = useState(null);
  const [action, setAction] = useState(null);
  const { toast } = useToast();

  const filteredJobs = useMemo(() => {
    return deliveryJobs.filter((job) => {
      const matchesStatus = status === "all" || job.status === status;
      const matchesVehicle = vehicle === "all" || job.vehicleType === vehicle;
      const searchable = `${job.title} ${job.shopName} ${job.deliveryAddress} ${job.serviceArea}`.toLowerCase();
      const matchesQuery = searchable.includes(query.toLowerCase());

      return matchesStatus && matchesVehicle && matchesQuery;
    });
  }, [query, status, vehicle]);

  function notify(title) {
    toast({ title });
    setAction(null);
  }

  return (
    <div className="delivery-page-shell animate-fade-in">
      <section className="delivery-hero">
        <div className="space-y-3">
          <Badge className="w-fit bg-[#ddb3a3] text-[#171e2b] hover:bg-[#ddb3a3]">
            Delivery marketplace
          </Badge>
          <h1 className="text-2xl font-black tracking-tight text-white sm:text-4xl">
            Seller and agent collaboration
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-white/70">
            Post delivery contracts, verify badges, track jobs, settle payments, and rate partners from one workflow.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Posted", "18"],
            ["Accepted", "9"],
            ["In transit", "6"],
            ["Verified agents", "42"],
          ].map(([label, value]) => (
            <div key={label} className="rounded-lg border border-white/10 bg-white/10 p-3">
              <p className="text-xs text-white/55">{label}</p>
              <p className="mt-1 text-2xl font-black text-white">{value}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-[1fr_180px] lg:grid-cols-[1fr_180px_180px]">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search jobs, shops, or service areas"
            className="h-11 pl-9"
          />
        </div>
        <Select value={vehicle} onValueChange={setVehicle}>
          <SelectTrigger className="h-11">
            <SelectValue placeholder="Vehicle" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All vehicles</SelectItem>
            <SelectItem value="motorcycle">Motorcycle</SelectItem>
            <SelectItem value="car">Car</SelectItem>
            <SelectItem value="truck">Truck</SelectItem>
          </SelectContent>
        </Select>
        <Button
          onClick={() => setAction("badge")}
          variant="outline"
          className="h-11 justify-start lg:justify-center"
        >
          <BadgeCheck className="mr-2 h-4 w-4" />
          Badge Manager
        </Button>
      </section>

      <Tabs value={status} onValueChange={setStatus}>
        <TabsList className="h-auto w-full justify-start overflow-x-auto rounded-lg bg-white p-1 shadow-sm">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="posted">Posted</TabsTrigger>
          <TabsTrigger value="accepted">Accepted</TabsTrigger>
          <TabsTrigger value="in_transit">In Transit</TabsTrigger>
          <TabsTrigger value="delivered">Delivered</TabsTrigger>
        </TabsList>
      </Tabs>

      <section className="grid gap-4 xl:grid-cols-2">
        {filteredJobs.map((job) => (
          <Card key={job.id} className="rounded-lg border-slate-200 bg-white shadow-sm">
            <CardContent className="space-y-4 p-4 sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    <Badge className={getStatusClass(job.status)}>
                      {job.status.replace("_", " ")}
                    </Badge>
                    <Badge variant="outline" className="capitalize">
                      <Truck className="mr-1 h-3.5 w-3.5" />
                      {job.vehicleType}
                    </Badge>
                    {job.insuranceCovered ? (
                      <Badge variant="outline" className="border-emerald-200 text-emerald-700">
                        <ShieldCheck className="mr-1 h-3.5 w-3.5" />
                        insured
                      </Badge>
                    ) : null}
                  </div>
                  <h2 className="text-lg font-black leading-tight text-[#171e2b]">
                    {job.title}
                  </h2>
                  <p className="text-sm text-slate-500">{job.shopName} - Order #{job.orderId}</p>
                </div>
                <div className="rounded-md bg-slate-50 px-3 py-2 text-left sm:text-right">
                  <p className="text-xs font-bold uppercase text-slate-500">Payout</p>
                  <p className="text-xl font-black text-[#171e2b]">
                    ETB {job.payout.toLocaleString("en-US")}
                  </p>
                </div>
              </div>

              <div className="grid gap-3 text-sm sm:grid-cols-3">
                <div className="flex gap-2 rounded-md bg-slate-50 p-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                  <span className="line-clamp-2">{job.deliveryAddress}</span>
                </div>
                <div className="flex gap-2 rounded-md bg-slate-50 p-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>{job.deliveryWindow}</span>
                </div>
                <div className="flex gap-2 rounded-md bg-slate-50 p-3">
                  <FileCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{job.contractSigned ? "Contract signed" : "Contract pending"}</span>
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-2">
                  {job.requiredBadges.slice(0, 3).map((badge) => (
                    <span key={badge} className="delivery-mini-chip">
                      {badge}
                    </span>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2 sm:flex">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSelectedJob(job);
                      setAction("accept");
                    }}
                  >
                    <BriefcaseBusiness className="mr-2 h-4 w-4" />
                    Review
                  </Button>
                  <Button
                    onClick={() => {
                      setSelectedJob(job);
                      setAction("detail");
                    }}
                  >
                    Details
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </section>

      <Dialog open={Boolean(action)} onOpenChange={(open) => !open && setAction(null)}>
        {action === "detail" ? (
          <JobDetailPanel
            job={selectedJob}
            onApply={() => notify("Application submitted for seller review")}
            onPay={() => setAction("payment")}
            onRate={() => setAction("rating")}
          />
        ) : null}
        {action === "accept" ? (
          <AcceptApplicationModal
            agent={agentProfile}
            onConfirm={() => notify("Contract generated for both signatures")}
          />
        ) : null}
        {action === "payment" ? (
          <PaymentModal
            job={selectedJob}
            onConfirm={(method) => notify(`Payment recorded with ${method}`)}
          />
        ) : null}
        {action === "rating" ? (
          <RatingModal
            counterpart={selectedJob?.shopName || "counterpart"}
            onSubmit={(value) => notify(`${value}-star rating submitted`)}
          />
        ) : null}
        {action === "badge" ? (
          <BadgeManager onIssue={(badgeType) => notify(`${badgeType} badge issued`)} />
        ) : null}
      </Dialog>
    </div>
  );
}

export default DeliveryJobsPage;
