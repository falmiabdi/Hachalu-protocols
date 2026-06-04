import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { BadgeCheck, CreditCard, Star, Upload } from "lucide-react";
import { useId, useState } from "react";

export function AcceptApplicationModal({ agent, onConfirm }) {
  const descriptionId = useId();

  return (
    <DialogContent className="sm:max-w-[520px]" descriptionId={descriptionId}>
      <DialogHeader>
        <DialogTitle>Accept Agent Application</DialogTitle>
        <DialogDescription id={descriptionId}>
          Review verification badges before assigning this delivery contract.
        </DialogDescription>
      </DialogHeader>
      <div className="space-y-4">
        <div className="rounded-lg border bg-slate-50 p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-black text-[#0f172a]">{agent.name}</p>
              <p className="text-sm text-slate-500">{agent.vehicle} - {agent.jobs} completed jobs</p>
            </div>
            <Badge className="bg-emerald-600 hover:bg-emerald-600">
              {agent.rating} rating
            </Badge>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {agent.badges.map((badge) => (
              <Badge key={badge} variant="outline" className="border-emerald-200 text-emerald-700">
                <BadgeCheck className="mr-1 h-3.5 w-3.5" />
                {badge}
              </Badge>
            ))}
          </div>
        </div>
        <Button onClick={onConfirm} className="w-full">
          Generate Contract
        </Button>
      </div>
    </DialogContent>
  );
}

export function PaymentModal({ job, onConfirm }) {
  const descriptionId = useId();
  const [method, setMethod] = useState("chapa");

  return (
    <DialogContent className="sm:max-w-[520px]" descriptionId={descriptionId}>
      <DialogHeader>
        <DialogTitle>Settle Delivery Payment</DialogTitle>
        <DialogDescription id={descriptionId}>
          Record seller to agent payment after delivery or dispute resolution.
        </DialogDescription>
      </DialogHeader>
      <div className="space-y-4">
        <div className="grid gap-2">
          <Label>Gateway</Label>
          <Select value={method} onValueChange={setMethod}>
            <SelectTrigger>
              <SelectValue placeholder="Choose gateway" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="chapa">Chapa</SelectItem>
              <SelectItem value="telebirr">Telebirr</SelectItem>
              <SelectItem value="paypal">PayPal</SelectItem>
              <SelectItem value="cod">COD settlement</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-2">
          <Label>Amount</Label>
          <Input value={`ETB ${Number(job?.payout || 0).toLocaleString("en-US")}`} readOnly />
        </div>
        <Button onClick={() => onConfirm(method)} className="w-full">
          <CreditCard className="mr-2 h-4 w-4" />
          Confirm Payment
        </Button>
      </div>
    </DialogContent>
  );
}

export function RatingModal({ counterpart = "counterpart", onSubmit }) {
  const descriptionId = useId();
  const [rating, setRating] = useState(5);

  return (
    <DialogContent className="sm:max-w-[520px]" descriptionId={descriptionId}>
      <DialogHeader>
        <DialogTitle>Rate {counterpart}</DialogTitle>
        <DialogDescription id={descriptionId}>
          Capture delivery feedback after the job is completed.
        </DialogDescription>
      </DialogHeader>
      <div className="space-y-4">
        <div className="flex gap-2">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRating(value)}
              className="rounded-md border p-2 transition hover:bg-amber-50"
              aria-label={`Rate ${value} stars`}
            >
              <Star
                className={`h-6 w-6 ${
                  value <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300"
                }`}
              />
            </button>
          ))}
        </div>
        <Textarea placeholder="Add a short delivery note..." />
        <Button onClick={() => onSubmit(rating)} className="w-full">
          Submit Rating
        </Button>
      </div>
    </DialogContent>
  );
}

export function BadgeManager({ onIssue }) {
  const descriptionId = useId();
  const [badgeType, setBadgeType] = useState("license");

  return (
    <DialogContent className="sm:max-w-[520px]" descriptionId={descriptionId}>
      <DialogHeader>
        <DialogTitle>Issue Verification Badge</DialogTitle>
        <DialogDescription id={descriptionId}>
          Admin workflow for approving identity, vehicle, license, insurance, or background proof.
        </DialogDescription>
      </DialogHeader>
      <div className="space-y-4">
        <div className="grid gap-2">
          <Label>User ID</Label>
          <Input placeholder="Paste delivery agent or seller user id" />
        </div>
        <div className="grid gap-2">
          <Label>Badge Type</Label>
          <Select value={badgeType} onValueChange={setBadgeType}>
            <SelectTrigger>
              <SelectValue placeholder="Choose badge type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="identity">Identity</SelectItem>
              <SelectItem value="vehicle">Vehicle</SelectItem>
              <SelectItem value="license">License</SelectItem>
              <SelectItem value="insurance">Insurance</SelectItem>
              <SelectItem value="background">Background</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={() => onIssue(badgeType)} className="w-full">
          <Upload className="mr-2 h-4 w-4" />
          Issue Badge
        </Button>
      </div>
    </DialogContent>
  );
}
