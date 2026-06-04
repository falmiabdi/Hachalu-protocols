import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchMyDeliveryProfile,
  updateDeliveryProfile,
  requestBadge,
} from "@/store/delivery/tracking-slice";
import { useToast } from "@/components/ui/use-toast";
import {
  Truck,
  Star,
  PackageCheck,
  Wallet,
  ShieldCheck,
  UploadCloud,
  Loader2,
  CheckCircle2,
  Clock,
  XCircle,
} from "lucide-react";

const VEHICLE_TYPES = ["motorcycle", "bicycle", "car", "van", "truck"];
const BADGE_TYPES = [
  { key: "identity", label: "Identity" },
  { key: "vehicle", label: "Vehicle" },
  { key: "license", label: "License" },
  { key: "insurance", label: "Insurance" },
  { key: "background", label: "Background Check" },
  { key: "stargebeya", label: "StarGebeya Verified" },
];

// Read a File into a base64 data URL (consistent with delivery-proof storage)
function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function StatusChip({ status }) {
  const map = {
    approved: { cls: "bg-emerald-50 text-emerald-700 border-emerald-200", Icon: CheckCircle2, label: "Approved" },
    pending: { cls: "bg-amber-50 text-amber-700 border-amber-200", Icon: Clock, label: "Pending" },
    rejected: { cls: "bg-red-50 text-red-700 border-red-200", Icon: XCircle, label: "Rejected" },
  };
  const m = map[status] || { cls: "bg-slate-50 text-slate-500 border-slate-200", Icon: ShieldCheck, label: "Not requested" };
  const { Icon } = m;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${m.cls}`}>
      <Icon className="h-3 w-3" /> {m.label}
    </span>
  );
}

export default function DeliveryProfile() {
  const dispatch = useDispatch();
  const { toast } = useToast();
  const { deliveryProfile } = useSelector((s) => s.deliveryTracking);

  const [form, setForm] = useState({
    vehicleType: "",
    vehiclePlate: "",
    licenseNumber: "",
    licenseDocumentUrl: "",
    insuranceDocumentUrl: "",
    isAvailable: true,
    serviceAreas: "",
  });
  const [saving, setSaving] = useState(false);
  const [badgeBusy, setBadgeBusy] = useState(null);

  useEffect(() => {
    dispatch(fetchMyDeliveryProfile());
  }, [dispatch]);

  useEffect(() => {
    const d = deliveryProfile?.deliveryInfo;
    if (d) {
      setForm({
        vehicleType: d.vehicleType || "",
        vehiclePlate: d.vehiclePlate || "",
        licenseNumber: d.licenseNumber || "",
        licenseDocumentUrl: d.licenseDocumentUrl || "",
        insuranceDocumentUrl: d.insuranceDocumentUrl || "",
        isAvailable: d.isAvailable !== false,
        serviceAreas: (d.serviceAreas || []).join(", "),
      });
    }
  }, [deliveryProfile]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleDoc = async (key, file) => {
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      set(key, dataUrl);
      toast({ title: `${file.name} attached` });
    } catch {
      toast({ title: "Could not read file", variant: "destructive" });
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await dispatch(
        updateDeliveryProfile({
          ...form,
          serviceAreas: form.serviceAreas,
        })
      ).unwrap();
      toast({ title: "Profile saved" });
      dispatch(fetchMyDeliveryProfile());
    } catch (err) {
      toast({ title: "Save failed", variant: "destructive", description: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleBadgeRequest = async (badgeKey, file) => {
    if (!file) {
      toast({ title: "Attach a document first", variant: "destructive" });
      return;
    }
    setBadgeBusy(badgeKey);
    try {
      const documentUrl = await fileToDataUrl(file);
      await dispatch(requestBadge({ badgeType: badgeKey, documentUrl })).unwrap();
      toast({ title: "Badge request submitted" });
      dispatch(fetchMyDeliveryProfile());
    } catch (err) {
      toast({ title: "Request failed", variant: "destructive", description: err.message });
    } finally {
      setBadgeBusy(null);
    }
  };

  const info = deliveryProfile?.deliveryInfo || {};
  const badges = info.verificationBadges || [];
  const badgeStatus = (key) => badges.find((b) => b.badgeType === key)?.status;

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-8 text-left animate-fade-in">
      {/* Header */}
      <div className="border-b border-slate-100 pb-4">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Agent Profile</h1>
        <p className="mt-1 text-xs font-semibold text-slate-500">
          Keep your vehicle, documents and service areas current to unlock more jobs.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { Icon: Star, label: "Rating", value: (info.rating || 0).toFixed(1), tint: "text-amber-600 bg-amber-50" },
          { Icon: PackageCheck, label: "Completed Jobs", value: info.completedJobs || 0, tint: "text-blue-600 bg-blue-50" },
          { Icon: Wallet, label: "Monthly Earnings", value: `${(info.monthlyEarnings || 0).toLocaleString()} ETB`, tint: "text-emerald-600 bg-emerald-50" },
        ].map(({ Icon, label, value, tint }) => (
          <div key={label} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className={`rounded-lg p-2.5 ${tint}`}>
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{label}</p>
              <p className="text-lg font-extrabold text-slate-900">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Profile form */}
      <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-800">
          <Truck className="h-4 w-4 text-blue-600" /> Vehicle & Documents
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-semibold text-slate-600">Vehicle Type</span>
            <select
              value={form.vehicleType}
              onChange={(e) => set("vehicleType", e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
            >
              <option value="">Select…</option>
              {VEHICLE_TYPES.map((v) => (
                <option key={v} value={v}>{v[0].toUpperCase() + v.slice(1)}</option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-600">Vehicle Plate</span>
            <input
              value={form.vehiclePlate}
              onChange={(e) => set("vehiclePlate", e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
              placeholder="e.g. AA-12345"
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-600">License Number</span>
            <input
              value={form.licenseNumber}
              onChange={(e) => set("licenseNumber", e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
              placeholder="Driver license #"
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-600">Service Areas (comma-separated cities)</span>
            <input
              value={form.serviceAreas}
              onChange={(e) => set("serviceAreas", e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
              placeholder="Addis Ababa, Adama, Bahir Dar"
            />
          </label>
        </div>

        {/* Document uploads */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {[
            { key: "licenseDocumentUrl", label: "License Document" },
            { key: "insuranceDocumentUrl", label: "Insurance Document" },
          ].map(({ key, label }) => (
            <div key={key} className="rounded-lg border border-dashed border-slate-300 p-3">
              <p className="text-xs font-semibold text-slate-600">{label}</p>
              <label className="mt-2 flex cursor-pointer items-center gap-2 text-xs font-medium text-blue-600 hover:text-blue-700">
                <UploadCloud className="h-4 w-4" />
                {form[key] ? "Replace file" : "Upload file"}
                <input
                  type="file"
                  className="hidden"
                  accept="image/*,application/pdf"
                  onChange={(e) => handleDoc(key, e.target.files?.[0])}
                />
              </label>
              {form[key] && (
                <p className="mt-1 text-[11px] font-semibold text-emerald-600">✓ Attached</p>
              )}
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-slate-800">Available for jobs</p>
            <p className="text-[11px] text-slate-500">Turn off to stop receiving new job matches.</p>
          </div>
          <button
            type="button"
            onClick={() => set("isAvailable", !form.isAvailable)}
            className={`relative h-6 w-11 rounded-full transition-colors ${form.isAvailable ? "bg-blue-600" : "bg-slate-300"}`}
          >
            <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${form.isAvailable ? "translate-x-5" : "translate-x-0.5"}`} />
          </button>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          Save Profile
        </button>
      </div>

      {/* Verification badges */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-800">
          <ShieldCheck className="h-4 w-4 text-blue-600" /> Verification Badges
        </h2>
        <p className="text-xs text-slate-500">
          Upload supporting documents and request admin verification. Verified agents
          gain priority for fragile and high-value deliveries.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {BADGE_TYPES.map(({ key, label }) => (
            <div key={key} className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
              <div>
                <p className="text-sm font-bold text-slate-800">{label}</p>
                <div className="mt-1">
                  <StatusChip status={badgeStatus(key)} />
                </div>
              </div>
              <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50">
                {badgeBusy === key ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <UploadCloud className="h-3.5 w-3.5" />
                )}
                Request
                <input
                  type="file"
                  className="hidden"
                  accept="image/*,application/pdf"
                  onChange={(e) => handleBadgeRequest(key, e.target.files?.[0])}
                />
              </label>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
