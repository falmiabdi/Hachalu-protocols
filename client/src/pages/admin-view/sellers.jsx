import {
  AlertCircle,
  Ban,
  Calendar,
  Check,
  Clock,
  Eye,
  FileBadge,
  Hash,
  ImageIcon,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Store,
  UserPlus,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";

function getSellerRegisterError(err) {
  const data = err?.response?.data;
  if (data?.message) {
    return {
      message: data.message,
      field: data.field || (data.code === "DUPLICATE_SELLER" ? "email" : null),
    };
  }
  if (err?.response?.status === 409) {
    return {
      message: "This email is already registered. Use a different email.",
      field: "email",
    };
  }
  return { message: "Seller registration failed. Please try again.", field: null };
}

const verificationStyles = {
  verified: "bg-emerald-50 text-emerald-700 border-emerald-200",
  submitted: "bg-blue-50 text-blue-700 border-blue-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
};

const operationalStyles = {
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  inactive: "bg-gray-50 text-gray-700 border-gray-200",
  suspended: "bg-red-50 text-red-700 border-red-200",
};

function formatDate(date) {
  if (!date) return "Not available";
  return new Date(date).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function getLocationText(location) {
  if (!location) return "Not provided";
  const parts = [
    location.address,
    location.kebele && `Kebele ${location.kebele}`,
    location.subCity,
    location.city,
    location.region,
    location.country,
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : "Not provided";
}

function DetailItem({ icon: Icon, label, value }) {
  return (
    <div className="space-y-1">
      <p className="flex items-center gap-2 text-xs font-bold uppercase text-gray-500">
        {Icon ? <Icon className="h-4 w-4" /> : null}
        {label}
      </p>
      <p className="break-words text-sm font-semibold text-[#0f172a]">{value || "Not provided"}</p>
    </div>
  );
}

function AssetPreview({ src, label, className }) {
  return (
    <div className={`overflow-hidden rounded-lg border border-gray-200 bg-gray-50 ${className || ""}`}>
      {src ? (
        <img src={src} alt={label} className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full min-h-28 flex-col items-center justify-center gap-2 text-gray-400">
          <ImageIcon className="h-8 w-8" />
          <span className="text-xs font-semibold">{label} not uploaded</span>
        </div>
      )}
    </div>
  );
}

function AdminSellers() {
  const [openRegisterSheet, setOpenRegisterSheet] = useState(false);
  const { toast } = useToast();
  const [businessName, setBusinessName] = useState("");
  const [sellerEmail, setSellerEmail] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [formError, setFormError] = useState("");
  const [errorField, setErrorField] = useState(null);
  const [sellers, setSellers] = useState([]);
  const [selectedShopId, setSelectedShopId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [isReviewing, setIsReviewing] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [joinDateSort, setJoinDateSort] = useState("newest");
  const [detailsOpen, setDetailsOpen] = useState(true);

  /* Seller self-registration moderation (User-level, not Shop-level) */
  const [pendingSellers, setPendingSellers] = useState([]);
  const [pendingActionId, setPendingActionId] = useState(null);
  const [pendingRejectReason, setPendingRejectReason] = useState({});

  const visibleSellers = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return sellers
      .filter((seller) => {
        if (!normalizedSearch) return true;

        const sellerInfo = seller.sellerId?.sellerInfo || {};
        const searchable = [
          seller.shopName,
          seller.category,
          seller.phone,
          seller.status,
          seller.verificationStatus,
          seller.location?.city,
          seller.location?.region,
          seller.sellerId?.userName,
          seller.sellerId?.email,
          sellerInfo.businessName,
          sellerInfo.phone,
          sellerInfo.sellerCategory,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return searchable.includes(normalizedSearch);
      })
      .sort((a, b) => {
        const aDate = new Date(a.sellerId?.createdAt || a.createdAt || 0).getTime();
        const bDate = new Date(b.sellerId?.createdAt || b.createdAt || 0).getTime();
        return joinDateSort === "newest" ? bDate - aDate : aDate - bDate;
      });
  }, [joinDateSort, searchTerm, sellers]);

  const selectedSeller = useMemo(
    () => sellers.find((seller) => seller._id === selectedShopId) || sellers[0] || null,
    [selectedShopId, sellers]
  );

  const fetchShops = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/admin/shops`, {
        withCredentials: true,
      });
      if (res.data?.success) {
        const shops = res.data.shops || [];
        setSellers(shops);
        if (!selectedShopId && shops.length) setSelectedShopId(shops[0]._id);
        if (selectedShopId && !shops.some((shop) => shop._id === selectedShopId)) {
          setSelectedShopId(shops[0]?._id || null);
        }
      }
    } catch (e) {
      console.error(e);
      toast({
        title: "Could not load sellers",
        description: "Please refresh the page and try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchPendingSellers = async () => {
    try {
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/api/admin/sellers/pending`,
        { withCredentials: true }
      );
      if (res.data?.success) setPendingSellers(res.data.data || []);
    } catch (e) {
      console.error("[fetchPendingSellers]", e);
    }
  };

  const handleApprovePending = async (userId) => {
    try {
      setPendingActionId(userId);
      const res = await axios.put(
        `${import.meta.env.VITE_API_URL}/api/admin/sellers/${userId}/approve`,
        {},
        { withCredentials: true }
      );
      if (res.data?.success) {
        toast({ title: "Seller approved", description: "They've been emailed and can now log in." });
        await Promise.all([fetchPendingSellers(), fetchShops()]);
      }
    } catch (e) {
      toast({
        title: "Approval failed",
        description: e?.response?.data?.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setPendingActionId(null);
    }
  };

  const handleRejectPending = async (userId) => {
    const reason = (pendingRejectReason[userId] || "").trim();
    if (!reason) {
      toast({
        title: "Rejection reason required",
        description: "Tell the seller why their application was not approved.",
        variant: "destructive",
      });
      return;
    }
    try {
      setPendingActionId(userId);
      const res = await axios.put(
        `${import.meta.env.VITE_API_URL}/api/admin/sellers/${userId}/reject`,
        { reason },
        { withCredentials: true }
      );
      if (res.data?.success) {
        toast({ title: "Seller rejected", description: "They've been notified by email." });
        setPendingRejectReason((prev) => {
          const next = { ...prev };
          delete next[userId];
          return next;
        });
        await fetchPendingSellers();
      }
    } catch (e) {
      toast({
        title: "Rejection failed",
        description: e?.response?.data?.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setPendingActionId(null);
    }
  };

  useEffect(() => {
    fetchShops();
    fetchPendingSellers();
  }, []);

  const clearFormErrors = () => {
    setFormError("");
    setErrorField(null);
  };

  const resetRegisterForm = () => {
    setBusinessName("");
    setSellerEmail("");
    clearFormErrors();
  };

  const handleOpenRegisterSheet = (open) => {
    setOpenRegisterSheet(open);
    if (!open) resetRegisterForm();
  };

  const handleCreateSeller = async () => {
    clearFormErrors();

    if (!businessName.trim() || !sellerEmail.trim()) {
      const message = "Business name and email are required.";
      setFormError(message);
      toast({ title: message, variant: "destructive" });
      return;
    }

    if (!sellerEmail.includes("@")) {
      const message = "Please enter a valid email address.";
      setFormError(message);
      setErrorField("email");
      toast({ title: message, variant: "destructive" });
      return;
    }

    try {
      setIsCreating(true);
      const response = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/admin/sellers/register`,
        {
          name: businessName.trim(),
          email: sellerEmail.trim().toLowerCase(),
        },
        { withCredentials: true }
      );

      if (response.data?.success) {
        toast({
          title: "Seller account created",
          description: response.data?.message || "Login credentials were sent by email.",
        });
        setOpenRegisterSheet(false);
        resetRegisterForm();
        fetchShops();
      } else {
        const message = response.data?.message || "Seller registration failed";
        setFormError(message);
        if (response.data?.field) setErrorField(response.data.field);
        toast({ title: message, variant: "destructive" });
      }
    } catch (err) {
      const { message, field } = getSellerRegisterError(err);
      setFormError(message);
      if (field) setErrorField(field);
      toast({
        title: err?.response?.status === 409 ? "Email already in use" : "Registration failed",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsCreating(false);
    }
  };

  const handleUpdateStatus = async (shopId, status) => {
    try {
      const res = await axios.put(
        `${import.meta.env.VITE_API_URL}/api/admin/shops/${shopId}/status`,
        { status },
        { withCredentials: true }
      );
      if (res.data?.success) {
        toast({ title: `Seller ${status}` });
        fetchShops();
      }
    } catch (e) {
      console.error("Failed to update status", e);
      toast({ title: "Status update failed", variant: "destructive" });
    }
  };

  const handleVerify = async (shopId) => {
    try {
      setIsReviewing(true);
      const res = await axios.put(
        `${import.meta.env.VITE_API_URL}/api/admin/shops/${shopId}/verify`,
        {},
        { withCredentials: true }
      );
      if (res.data?.success) {
        toast({
          title: "Seller account verified",
          description: "The seller can now operate as an approved shop.",
        });
        setRejectionReason("");
        fetchShops();
      }
    } catch (e) {
      toast({
        title: "Verification failed",
        description: e?.response?.data?.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsReviewing(false);
    }
  };

  const handleReject = async (shopId) => {
    if (!rejectionReason.trim()) {
      toast({
        title: "Rejection reason required",
        description: "Add a clear reason so the seller knows what to fix.",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsReviewing(true);
      const res = await axios.put(
        `${import.meta.env.VITE_API_URL}/api/admin/shops/${shopId}/reject`,
        { rejectionReason: rejectionReason.trim() },
        { withCredentials: true }
      );
      if (res.data?.success) {
        toast({
          title: "Seller account rejected",
          description: "The seller has been notified with your reason.",
        });
        setRejectionReason("");
        fetchShops();
      }
    } catch (e) {
      toast({
        title: "Rejection failed",
        description: e?.response?.data?.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsReviewing(false);
    }
  };

  const pendingCount = sellers.filter((seller) =>
    ["pending", "submitted"].includes(seller.verificationStatus)
  ).length;

  return (
    <div className="space-y-6 p-6 animate-fade-in">
      <div className="flex flex-col gap-4 border-b border-gray-100 pb-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#0f172a]">
            Seller Management
          </h1>
          <p className="mt-1 text-xs font-semibold text-gray-400">
            Review seller account details, verify qualified shops, and reject incomplete submissions.
          </p>
        </div>
        <Button
          onClick={() => handleOpenRegisterSheet(true)}
          className="flex items-center gap-2 rounded-lg bg-orange-600 font-bold text-white shadow-md hover:bg-orange-700"
        >
          <UserPlus className="h-5 w-5" />
          <span>Register Seller</span>
        </Button>
      </div>

      {pendingSellers.length > 0 ? (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-amber-900">
                Pending seller registrations ({pendingSellers.length})
              </h2>
              <p className="text-xs font-semibold text-amber-700">
                Self-registered sellers awaiting approval before they can log in.
              </p>
            </div>
          </div>
          <div className="space-y-3">
            {pendingSellers.map((s) => (
              <div
                key={s._id}
                className="rounded-md border border-amber-200 bg-white p-4"
              >
                <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold text-[#0f172a]">
                      {s.sellerInfo?.businessName || s.userName}
                    </p>
                    <p className="truncate text-xs font-semibold text-gray-500">
                      {s.email} · {s.sellerInfo?.phone || "no phone"}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      Category: {s.sellerInfo?.sellerCategory || "—"} · Location:{" "}
                      {[s.sellerInfo?.location?.city, s.sellerInfo?.location?.region]
                        .filter(Boolean)
                        .join(", ") || "—"}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      Submitted {formatDate(s.createdAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button
                      size="sm"
                      onClick={() => handleApprovePending(s._id)}
                      disabled={pendingActionId === s._id}
                      className="bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      <Check className="mr-1 h-4 w-4" />
                      Approve
                    </Button>
                  </div>
                </div>
                <div className="mt-3 flex flex-col gap-2 md:flex-row md:items-center">
                  <Input
                    placeholder="Reason for rejection"
                    value={pendingRejectReason[s._id] || ""}
                    onChange={(e) =>
                      setPendingRejectReason((prev) => ({
                        ...prev,
                        [s._id]: e.target.value,
                      }))
                    }
                    className="md:flex-1"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleRejectPending(s._id)}
                    disabled={pendingActionId === s._id}
                    className="border-red-200 text-red-700 hover:bg-red-50"
                  >
                    <X className="mr-1 h-4 w-4" />
                    Reject
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <p className="text-xs font-bold uppercase text-gray-500">Total sellers</p>
          <p className="mt-2 text-2xl font-black text-[#0f172a]">{sellers.length}</p>
        </div>
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
          <p className="text-xs font-bold uppercase text-amber-700">Awaiting review</p>
          <p className="mt-2 text-2xl font-black text-amber-800">{pendingCount}</p>
        </div>
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
          <p className="text-xs font-bold uppercase text-emerald-700">Verified</p>
          <p className="mt-2 text-2xl font-black text-emerald-800">
            {sellers.filter((seller) => seller.verificationStatus === "verified").length}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-gray-200 bg-white p-4 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search sellers by shop, email, phone, city, status..."
            className="pl-9"
          />
        </div>
        <select
          value={joinDateSort}
          onChange={(e) => setJoinDateSort(e.target.value)}
          className="h-10 rounded-md border border-input bg-background px-3 text-sm font-semibold text-[#0f172a] ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          aria-label="Sort sellers by join date"
        >
          <option value="newest">Newest joined first</option>
          <option value="oldest">Oldest joined first</option>
        </select>
      </div>

      {loading ? (
        <div className="rounded-lg border border-gray-200 bg-white p-10 text-sm font-semibold text-gray-500">
          Loading sellers...
        </div>
      ) : sellers.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 bg-white p-12 text-center">
          <Store className="mx-auto h-10 w-10 text-gray-300" />
          <h2 className="mt-4 text-lg font-bold text-[#0f172a]">No sellers registered yet</h2>
          <p className="mt-1 text-sm text-gray-500">Create the first seller account to begin onboarding.</p>
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 gap-6 ${
            detailsOpen && selectedSeller ? "xl:grid-cols-[380px_1fr]" : ""
          }`}
        >
          <div className="space-y-3">
            {visibleSellers.length === 0 ? (
              <div className="rounded-lg border border-dashed border-gray-300 bg-white p-8 text-center">
                <p className="text-sm font-semibold text-gray-500">No sellers match your search.</p>
              </div>
            ) : null}

            {visibleSellers.map((seller) => (
              <button
                key={seller._id}
                type="button"
                onClick={() => {
                  setSelectedShopId(seller._id);
                  setRejectionReason("");
                  setDetailsOpen(true);
                }}
                className={`w-full rounded-lg border bg-white p-4 text-left transition-all ${
                  detailsOpen && selectedSeller?._id === seller._id
                    ? "border-orange-500 shadow-md"
                    : "border-gray-200 hover:border-gray-300 hover:shadow-sm"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                    {seller.logo ? (
                      <img src={seller.logo} alt="" className="h-full w-full rounded-lg object-cover" />
                    ) : (
                      <Store className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate text-sm font-extrabold text-[#0f172a]">
                        {seller.shopName || "Unnamed shop"}
                      </h3>
                      <Eye className="h-4 w-4 shrink-0 text-gray-400" />
                    </div>
                    <p className="mt-1 truncate text-xs font-semibold text-gray-500">
                      {seller.sellerId?.email || "No email"}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-gray-400">
                      Joined {formatDate(seller.sellerId?.createdAt || seller.createdAt)}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Badge
                        variant="outline"
                        className={verificationStyles[seller.verificationStatus] || verificationStyles.pending}
                      >
                        {seller.verificationStatus}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={operationalStyles[seller.status] || operationalStyles.inactive}
                      >
                        {seller.status}
                      </Badge>
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {detailsOpen && selectedSeller ? (
            <Card className="overflow-hidden rounded-lg border-gray-200 bg-white shadow-sm">
              <CardHeader className="border-b border-gray-100 bg-gray-50 p-0">
                <div className="relative">
                  <AssetPreview src={selectedSeller.banner} label="Banner" className="h-24 rounded-none border-0 md:h-28" />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setDetailsOpen(false)}
                    className="absolute right-3 top-3 bg-white/95 text-gray-700 shadow-sm hover:bg-white"
                    aria-label="Close seller details"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex flex-col gap-4 p-5 lg:flex-row lg:items-end lg:justify-between">
                  <div className="flex items-end gap-4">
                    <AssetPreview src={selectedSeller.logo} label="Logo" className="h-16 w-16 shrink-0" />
                    <AssetPreview
                      src={selectedSeller.sellerId?.sellerInfo?.profileImage}
                      label="Manager"
                      className="h-16 w-16 shrink-0 rounded-full"
                    />
                    <div>
                      <h2 className="text-xl font-black text-[#0f172a]">{selectedSeller.shopName}</h2>
                      <p className="mt-1 text-sm font-semibold text-gray-500">
                        {selectedSeller.sellerId?.sellerInfo?.businessName || selectedSeller.sellerId?.userName}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge
                      variant="outline"
                      className={verificationStyles[selectedSeller.verificationStatus] || verificationStyles.pending}
                    >
                      <ShieldCheck className="mr-1 h-3.5 w-3.5" />
                      {selectedSeller.verificationStatus}
                    </Badge>
                    <Badge
                      variant="outline"
                      className={operationalStyles[selectedSeller.status] || operationalStyles.inactive}
                    >
                      {selectedSeller.status}
                    </Badge>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-6 p-6">
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  <DetailItem icon={Mail} label="Seller email" value={selectedSeller.sellerId?.email} />
                  <DetailItem icon={Phone} label="Phone" value={selectedSeller.phone || selectedSeller.sellerId?.sellerInfo?.phone} />
                  <DetailItem icon={Store} label="Business name" value={selectedSeller.shopName || selectedSeller.sellerId?.sellerInfo?.businessName} />
                  <DetailItem icon={Store} label="Category" value={selectedSeller.category || selectedSeller.sellerId?.sellerInfo?.sellerCategory} />
                  <DetailItem icon={FileBadge} label="Commercial license" value={selectedSeller.commercialLicense} />
                  <DetailItem icon={Hash} label="TIN number" value={selectedSeller.tinNumber} />
                  <DetailItem icon={Calendar} label="Seller joined" value={formatDate(selectedSeller.sellerId?.createdAt)} />
                  <div className="lg:col-span-2">
                    <DetailItem icon={MapPin} label="Shop location" value={getLocationText(selectedSeller.location)} />
                  </div>
                </div>

                <div className="rounded-lg border border-gray-200 bg-white p-4">
                  <p className="text-xs font-bold uppercase text-gray-500">Shop description</p>
                  <p className="mt-2 whitespace-pre-line text-sm leading-6 text-gray-700">
                    {selectedSeller.description || "No description provided."}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                  <div className="rounded-lg border border-gray-200 p-4">
                    <DetailItem icon={Clock} label="Submitted" value={formatDate(selectedSeller.profileSubmittedDate)} />
                  </div>
                  <div className="rounded-lg border border-gray-200 p-4">
                    <DetailItem icon={ShieldCheck} label="Verified on" value={formatDate(selectedSeller.verificationApprovedDate)} />
                  </div>
                  <div className="rounded-lg border border-gray-200 p-4">
                    <DetailItem label="Reviewed by" value={selectedSeller.verifiedBy?.userName || "Not reviewed"} />
                  </div>
                </div>

                {selectedSeller.verificationStatus === "rejected" && selectedSeller.rejectionReason ? (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                    <p className="font-bold">Last rejection reason</p>
                    <p className="mt-2 whitespace-pre-line">{selectedSeller.rejectionReason}</p>
                  </div>
                ) : null}

                <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                  <Label htmlFor="rejection-reason" className="text-xs font-bold uppercase text-gray-600">
                    Rejection reason
                  </Label>
                  <Textarea
                    id="rejection-reason"
                    placeholder="Explain what the seller needs to fix before approval..."
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    className="mt-2 bg-white"
                    rows={4}
                  />
                  <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        onClick={() => handleVerify(selectedSeller._id)}
                        disabled={isReviewing || selectedSeller.verificationStatus === "verified"}
                        className="bg-emerald-600 text-white hover:bg-emerald-700"
                      >
                        <Check className="mr-2 h-4 w-4" />
                        Verify Seller
                      </Button>
                      <Button
                        onClick={() => handleReject(selectedSeller._id)}
                        disabled={isReviewing}
                        variant="outline"
                        className="border-red-200 text-red-700 hover:bg-red-50"
                      >
                        <X className="mr-2 h-4 w-4" />
                        Reject Seller
                      </Button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {selectedSeller.status === "active" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-red-200 text-red-700 hover:bg-red-50"
                          onClick={() => handleUpdateStatus(selectedSeller._id, "inactive")}
                        >
                          <Ban className="mr-1 h-4 w-4" />
                          Deactivate
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                          onClick={() => handleUpdateStatus(selectedSeller._id, "active")}
                        >
                          <Check className="mr-1 h-4 w-4" />
                          Activate
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : null}
        </div>
      )}

      <Sheet open={openRegisterSheet} onOpenChange={handleOpenRegisterSheet}>
        <SheetContent side="right" className="w-[400px] sm:w-[540px]">
          <SheetHeader>
            <SheetTitle>Register New Seller</SheetTitle>
            <SheetDescription>
              Enter the business name and email. If the email is already registered, you will see an
              error and can pick a different one.
            </SheetDescription>
          </SheetHeader>
          <div className="space-y-4 py-6">
            {formError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <p>{formError}</p>
              </div>
            ) : null}
            <div className="space-y-2">
              <Label htmlFor="business-name">Business Name</Label>
              <Input
                id="business-name"
                placeholder="Enter business name"
                value={businessName}
                onChange={(e) => {
                  setBusinessName(e.target.value);
                  if (errorField === "name") clearFormErrors();
                }}
                className={errorField === "name" ? "border-red-500 focus-visible:ring-red-500" : ""}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="seller-email">Email</Label>
              <Input
                id="seller-email"
                type="email"
                placeholder="Enter email address"
                value={sellerEmail}
                onChange={(e) => {
                  setSellerEmail(e.target.value);
                  if (errorField === "email") clearFormErrors();
                }}
                className={errorField === "email" ? "border-red-500 focus-visible:ring-red-500" : ""}
                aria-invalid={errorField === "email"}
              />
              {errorField === "email" ? (
                <p className="text-xs font-medium text-red-600">
                  This email cannot be used. Try another address or find the existing seller in the
                  list.
                </p>
              ) : null}
            </div>
            <Button
              className="w-full bg-[#0f172a] text-white"
              onClick={handleCreateSeller}
              disabled={isCreating}
            >
              {isCreating ? "Creating..." : "Create Seller Account"}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

export default AdminSellers;
