import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchShopProfile, updateShopProfile } from "@/store/seller/shop-slice";
import { refreshUser } from "@/store/auth-slice";
import {
  Store,
  Save,
  Phone,
  MapPin,
  Info,
  Send,
  MessageCircle,
  Facebook,
  Image as ImageIcon,
  X,
  UserCircle,
  FileBadge,
  CheckCircle2,
  Loader2,
  Pencil,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/use-toast";
import ProductImageUpload from "@/components/admin-view/image-upload";
import VerifiedBadge from "@/components/common/verified-badge";
import { categoryHierarchy } from "@/config";

const SHOP_CATEGORIES = categoryHierarchy.map((c) => ({
  id: c.id,
  label: c.label?.en || c.id,
}));

/* ─────────────────────────────────────────────────────────────
   Reusable field label with strong contrast.
   The previous design used text-gray-400/500, which fails WCAG
   AA at small font sizes. slate-800 lifts contrast above 7:1
   while keeping the visual hierarchy.
───────────────────────────────────────────────────────────── */
function FieldLabel({ htmlFor, children, required }) {
  return (
    <Label
      htmlFor={htmlFor}
      className="text-sm font-semibold text-slate-800"
    >
      {children}
      {required ? <span className="ml-1 text-rose-600">*</span> : null}
    </Label>
  );
}

function SectionCard({ icon: Icon, title, description, children }) {
  return (
    <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <CardHeader className="border-b border-slate-200 bg-slate-50 py-4">
        <CardTitle className="flex items-center gap-2 text-lg font-bold text-slate-900">
          {Icon ? <Icon className="h-5 w-5 text-indigo-600" /> : null}
          {title}
        </CardTitle>
        {description ? (
          <CardDescription className="text-sm font-medium text-slate-600">
            {description}
          </CardDescription>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-5 p-6">{children}</CardContent>
    </Card>
  );
}

function StatusBanner({ status, rejectionReason, justSaved }) {
  if (justSaved) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-emerald-300 bg-emerald-50 p-4 shadow-sm">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
        <div className="text-sm text-emerald-900">
          <p className="font-bold">Submitted for admin review</p>
          <p className="mt-1 font-medium text-emerald-800">
            Your shop profile was saved. The admin team has been notified and
            will review your details shortly. You'll be able to publish products
            once your shop is verified.
          </p>
        </div>
      </div>
    );
  }

  if (status === "verified") {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-emerald-300 bg-emerald-50 p-4 shadow-sm">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
        <div className="text-sm text-emerald-900">
          <p className="font-bold">Shop verified</p>
          <p className="mt-1 font-medium text-emerald-800">
            You can now add products and start selling on StarGebeya.
          </p>
        </div>
      </div>
    );
  }

  if (status === "submitted") {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-sky-300 bg-sky-50 p-4 shadow-sm">
        <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-sky-600" />
        <div className="text-sm text-sky-900">
          <p className="font-bold">Awaiting admin review</p>
          <p className="mt-1 font-medium text-sky-800">
            Your profile is in the admin queue. You can keep editing details
            below — every update re-submits the profile for review.
          </p>
        </div>
      </div>
    );
  }

  if (status === "rejected") {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-rose-300 bg-rose-50 p-4 shadow-sm">
        <X className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
        <div className="text-sm text-rose-900">
          <p className="font-bold">Shop application rejected</p>
          {rejectionReason ? (
            <p className="mt-1 font-medium text-rose-800">
              <span className="font-semibold">Reason: </span>
              {rejectionReason}
            </p>
          ) : null}
          <p className="mt-1 font-medium text-rose-800">
            Update the details below and click <em>Update &amp; Resubmit</em> to
            try again.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 shadow-sm">
      <Pencil className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
      <div className="text-sm text-amber-900">
        <p className="font-bold">Complete your shop profile</p>
        <p className="mt-1 font-medium text-amber-800">
          Fill in all required (<span className="text-rose-600">*</span>) fields
          and click <em>Submit for Admin Review</em>. You'll be able to publish
          products once approved.
        </p>
      </div>
    </div>
  );
}

function SellerShopProfile() {
  const dispatch = useDispatch();
  const { toast } = useToast();
  const { shop, isLoading } = useSelector((state) => state.sellerShop);

  const [shopName, setShopName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(
    SHOP_CATEGORIES[0]?.id || "graduation_suits"
  );
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [commercialLicense, setCommercialLicense] = useState("");
  const [tinNumber, setTinNumber] = useState("");

  const [region, setRegion] = useState("");
  const [city, setCity] = useState("");
  const [subCity, setSubCity] = useState("");
  const [kebele, setKebele] = useState("");
  const [address, setAddress] = useState("");

  const [telegram, setTelegram] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [facebook, setFacebook] = useState("");

  const [logoFile, setLogoFile] = useState(null);
  const [logoUrl, setLogoUrl] = useState("");
  const [logoLoading, setLogoLoading] = useState(false);

  const [bannerFile, setBannerFile] = useState(null);
  const [bannerUrl, setBannerUrl] = useState("");
  const [bannerLoading, setBannerLoading] = useState(false);

  const [photoFile, setPhotoFile] = useState(null);
  const [photoUrl, setPhotoUrl] = useState("");
  const [photoLoading, setPhotoLoading] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  /* Drives the success banner shown after a save lands. Auto-hides on
     the next edit so it never lies about the current draft state. */
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    dispatch(fetchShopProfile());
  }, [dispatch]);

  useEffect(() => {
    if (shop) {
      setShopName(shop.shopName || "");
      setDescription(shop.description || "");
      setCategory(
        SHOP_CATEGORIES.some((c) => c.id === shop.category)
          ? shop.category
          : SHOP_CATEGORIES[0]?.id || "graduation_suits"
      );
      setPhone(shop.phone || "");
      setEmail(shop.email || "");
      setCommercialLicense(shop.commercialLicense || "");
      setTinNumber(shop.tinNumber || "");

      const loc = shop.location || {};
      setRegion(loc.region || "");
      setCity(loc.city || "");
      setSubCity(loc.subCity || "");
      setKebele(loc.kebele || "");
      setAddress(loc.address || "");

      const soc = shop.socialLinks || {};
      setTelegram(soc.telegram || "");
      setWhatsapp(soc.whatsapp || "");
      setFacebook(soc.facebook || "");

      setLogoUrl(shop.logo || "");
      setBannerUrl(shop.banner || "");
      setPhotoUrl(shop.sellerId?.sellerInfo?.profileImage || "");
    }
  }, [shop]);

  /* Any edit invalidates the green "saved" banner — otherwise the
     state in the UI no longer matches what's on the server. */
  const markDirty = () => {
    if (justSaved) setJustSaved(false);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!shopName || !phone || !description || !region || !city || !address) {
      toast({
        title: "Missing required fields",
        description:
          "Shop name, phone, description, region, city and street address are required to submit your profile.",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsSaving(true);
      const payload = {
        shopName,
        description,
        category,
        logo: logoUrl,
        banner: bannerUrl,
        profileImage: photoUrl,
        phone,
        email,
        commercialLicense,
        tinNumber,
        location: { region, city, subCity, kebele, address },
        socialLinks: { telegram, whatsapp, facebook },
      };

      const result = await dispatch(updateShopProfile(payload)).unwrap();
      if (result?.success) {
        toast({
          title:
            result.data?.verificationStatus === "verified"
              ? "Shop profile updated"
              : "Submitted for admin review",
          description:
            result.message ||
            "Your shop profile was saved and sent to the admin team.",
        });
        setJustSaved(true);
        dispatch(fetchShopProfile());
        dispatch(refreshUser());
      }
    } catch (err) {
      toast({
        title: "Update failed",
        description:
          err?.message || "Something went wrong while saving your shop profile.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 p-6">
        <Skeleton className="h-12 w-1/3 bg-slate-100" />
        <Skeleton className="h-64 w-full rounded-2xl bg-slate-100" />
        <div className="grid grid-cols-2 gap-6">
          <Skeleton className="h-80 rounded-xl bg-slate-100" />
          <Skeleton className="h-80 rounded-xl bg-slate-100" />
        </div>
      </div>
    );
  }

  const verificationStatus = shop?.verificationStatus || "pending";
  const isExistingShop = !!shop?.shopName;
  const submitLabel = (() => {
    if (isSaving) return "Saving…";
    if (verificationStatus === "verified") return "Update Profile";
    if (verificationStatus === "rejected") return "Update & Resubmit";
    if (verificationStatus === "submitted") return "Update & Resubmit";
    if (isExistingShop) return "Update & Submit for Review";
    return "Submit for Admin Review";
  })();

  return (
    <div className="animate-fade-in space-y-6 p-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
              Shop Profile &amp; Verification
            </h1>
            {verificationStatus === "verified" ? <VerifiedBadge size="md" /> : null}
          </div>
          <p className="mt-1 text-sm font-medium text-slate-600">
            Fill in your storefront details below. Submitting sends the profile
            to the admin team for verification.
          </p>
        </div>
      </div>

      <StatusBanner
        status={verificationStatus}
        rejectionReason={shop?.rejectionReason}
        justSaved={justSaved}
      />

      <form
        onSubmit={handleSave}
        onChange={markDirty}
        className="grid grid-cols-1 gap-8 lg:grid-cols-3"
      >
        <div className="space-y-6 lg:col-span-1">
          <SectionCard
            icon={UserCircle}
            title="Manager Profile Photo"
            description="A friendly face builds buyer trust. Shown on your dashboard."
          >
            {photoUrl ? (
              <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <img
                  src={photoUrl}
                  alt="Manager"
                  className="h-16 w-16 rounded-full border-2 border-indigo-200 bg-white object-cover shadow-sm"
                />
                <div className="flex-1 text-sm font-semibold text-emerald-700">
                  Photo set
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPhotoUrl("");
                    markDirty();
                  }}
                  className="rounded-lg p-2 text-rose-600 transition hover:bg-rose-50 hover:text-rose-700"
                  title="Remove photo"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            ) : (
              <ProductImageUpload
                imageFile={photoFile}
                setImageFile={setPhotoFile}
                imageLoadingState={photoLoading}
                setImageLoadingState={setPhotoLoading}
                uploadedImageUrl={photoUrl}
                setUploadedImageUrl={(url) => {
                  setPhotoUrl(url);
                  markDirty();
                }}
                isCustomStyling={true}
              />
            )}
          </SectionCard>

          <SectionCard
            icon={ImageIcon}
            title="Store Branding Assets"
            description="Upload your shop's logo and banner."
          >
            <div>
              <FieldLabel required>Shop Logo (1:1)</FieldLabel>
              {logoUrl ? (
                <div className="mt-2 flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <img
                    src={logoUrl}
                    alt="Shop Logo"
                    className="h-16 w-16 rounded-xl border bg-white object-cover shadow-sm"
                  />
                  <div className="flex-1 text-sm font-semibold text-emerald-700">
                    Logo set
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setLogoUrl("");
                      markDirty();
                    }}
                    className="rounded-lg p-2 text-rose-600 transition hover:bg-rose-50 hover:text-rose-700"
                    title="Remove logo"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              ) : (
                <div className="mt-2">
                  <ProductImageUpload
                    imageFile={logoFile}
                    setImageFile={setLogoFile}
                    imageLoadingState={logoLoading}
                    setImageLoadingState={setLogoLoading}
                    uploadedImageUrl={logoUrl}
                    setUploadedImageUrl={(url) => {
                      setLogoUrl(url);
                      markDirty();
                    }}
                    isCustomStyling={true}
                  />
                </div>
              )}
            </div>

            <div className="border-t border-slate-200 pt-4">
              <FieldLabel required>Storefront Banner (16:9)</FieldLabel>
              {bannerUrl ? (
                <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="mb-2 flex items-center gap-2">
                    <span className="flex-1 text-sm font-semibold text-emerald-700">
                      Banner set
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setBannerUrl("");
                        markDirty();
                      }}
                      className="rounded-lg p-2 text-rose-600 transition hover:bg-rose-50 hover:text-rose-700"
                      title="Remove banner"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  <img
                    src={bannerUrl}
                    alt="Shop Banner"
                    className="h-24 w-full rounded-lg border bg-white object-cover shadow-sm"
                  />
                </div>
              ) : (
                <div className="mt-2">
                  <ProductImageUpload
                    imageFile={bannerFile}
                    setImageFile={setBannerFile}
                    imageLoadingState={bannerLoading}
                    setImageLoadingState={setBannerLoading}
                    uploadedImageUrl={bannerUrl}
                    setUploadedImageUrl={(url) => {
                      setBannerUrl(url);
                      markDirty();
                    }}
                    isCustomStyling={true}
                  />
                </div>
              )}
            </div>
          </SectionCard>

          <SectionCard
            icon={Store}
            title="Customer Contact Channels"
            description="Optional — point buyers to your messaging apps."
          >
            <div className="space-y-2">
              <FieldLabel htmlFor="telegram">
                <span className="inline-flex items-center gap-2">
                  <Send className="h-4 w-4 text-sky-600" /> Telegram username
                </span>
              </FieldLabel>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-sm font-bold text-slate-500">
                  @
                </span>
                <Input
                  id="telegram"
                  value={telegram}
                  onChange={(e) => setTelegram(e.target.value)}
                  placeholder="my_shop_telegram"
                  className="pl-7"
                />
              </div>
            </div>
            <div className="space-y-2">
              <FieldLabel htmlFor="whatsapp">
                <span className="inline-flex items-center gap-2">
                  <MessageCircle className="h-4 w-4 text-emerald-600" /> WhatsApp
                  number
                </span>
              </FieldLabel>
              <Input
                id="whatsapp"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="+251 9xx xxx xxx"
              />
            </div>
            <div className="space-y-2">
              <FieldLabel htmlFor="facebook">
                <span className="inline-flex items-center gap-2">
                  <Facebook className="h-4 w-4 text-indigo-600" /> Facebook page
                </span>
              </FieldLabel>
              <Input
                id="facebook"
                value={facebook}
                onChange={(e) => setFacebook(e.target.value)}
                placeholder="facebook.com/myshop"
              />
            </div>
          </SectionCard>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <SectionCard
            icon={Info}
            title="Storefront Profile Details"
            description="Tell buyers what you sell and how to reach you."
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <FieldLabel htmlFor="shopName" required>
                  Shop name
                </FieldLabel>
                <Input
                  id="shopName"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="e.g. Bespoke Tailoring Addis"
                  required
                />
              </div>
              <div className="space-y-2">
                <FieldLabel htmlFor="category">Specialized catalog</FieldLabel>
                <select
                  id="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {SHOP_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <FieldLabel htmlFor="phone" required>
                  Business phone number
                </FieldLabel>
                <div className="relative">
                  <Phone className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                  <Input
                    id="phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+251 9xx xxx xxx"
                    className="pl-9"
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <FieldLabel htmlFor="email">Business email</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contact@myshop.com"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <FieldLabel htmlFor="commercialLicense">
                  <span className="inline-flex items-center gap-2">
                    <FileBadge className="h-4 w-4 text-indigo-600" />
                    Commercial license number
                  </span>
                </FieldLabel>
                <Input
                  id="commercialLicense"
                  value={commercialLicense}
                  onChange={(e) => setCommercialLicense(e.target.value)}
                  placeholder="e.g. ET-MOT-12345678 (trade / business permit no.)"
                />
                <p className="text-xs font-medium text-slate-600">
                  Number on your government-issued business / trade license.
                </p>
              </div>
              <div className="space-y-2">
                <FieldLabel htmlFor="tinNumber">
                  <span className="inline-flex items-center gap-2">
                    <FileBadge className="h-4 w-4 text-indigo-600" />
                    TIN number
                  </span>
                </FieldLabel>
                <Input
                  id="tinNumber"
                  value={tinNumber}
                  onChange={(e) => setTinNumber(e.target.value)}
                  placeholder="e.g. 0012345678 (Tax Identification Number)"
                />
                <p className="text-xs font-medium text-slate-600">
                  Your Tax Identification Number issued by the revenue authority.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <FieldLabel htmlFor="description" required>
                Business description
              </FieldLabel>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what you sell, your service times, fabrics, custom packages, etc."
                className="min-h-[120px] resize-none"
                required
              />
            </div>
          </SectionCard>

          <SectionCard
            icon={MapPin}
            title="Physical Shop Location"
            description="Where buyers can visit you in person."
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <FieldLabel htmlFor="region" required>
                  Region / state
                </FieldLabel>
                <Input
                  id="region"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  placeholder="e.g. Addis Ababa"
                  required
                />
              </div>
              <div className="space-y-2">
                <FieldLabel htmlFor="city" required>
                  City
                </FieldLabel>
                <Input
                  id="city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Addis Ababa"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <FieldLabel htmlFor="subCity">Sub-city</FieldLabel>
                <Input
                  id="subCity"
                  value={subCity}
                  onChange={(e) => setSubCity(e.target.value)}
                  placeholder="e.g. Bole"
                />
              </div>
              <div className="space-y-2">
                <FieldLabel htmlFor="kebele">Kebele / woreda</FieldLabel>
                <Input
                  id="kebele"
                  value={kebele}
                  onChange={(e) => setKebele(e.target.value)}
                  placeholder="e.g. 03"
                />
              </div>
            </div>

            <div className="space-y-2">
              <FieldLabel htmlFor="address" required>
                Street address
              </FieldLabel>
              <Input
                id="address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. Bole Road, Mafi Mall 2nd Floor Room 204"
                required
              />
            </div>
          </SectionCard>

          <div className="sticky bottom-4 z-10 flex flex-col items-stretch gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-lg md:flex-row md:items-center md:justify-between">
            <div className="text-sm font-medium text-slate-700">
              {justSaved ? (
                <span className="inline-flex items-center gap-2 text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  Changes saved and sent to admin.
                </span>
              ) : (
                <span>
                  Click <span className="font-bold text-slate-900">{submitLabel}</span> to
                  send your changes to the admin team.
                </span>
              )}
            </div>
            <Button
              type="submit"
              disabled={isSaving || logoLoading || bannerLoading}
              className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-8 py-6 font-bold text-white shadow-md shadow-indigo-500/30 transition-all hover:bg-indigo-700 active:scale-95 disabled:opacity-70"
            >
              {isSaving ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Save className="h-5 w-5" />
              )}
              <span>{submitLabel}</span>
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}

export default SellerShopProfile;
