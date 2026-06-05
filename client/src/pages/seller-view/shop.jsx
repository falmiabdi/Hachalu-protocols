import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchShopProfile, updateShopProfile } from "@/store/seller/shop-slice";
import { checkAuth } from "@/store/auth-slice";
import { Store, Save, Phone, MapPin, Info, Send, MessageCircle, Facebook, Image as ImageIcon, X, UserCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/use-toast";
import ProductImageUpload from "@/components/admin-view/image-upload";
import VerifiedBadge from "@/components/common/verified-badge";
import { categoryHierarchy } from "@/config";

// Top-level shop categories (aligned with product categoryHierarchy)
const SHOP_CATEGORIES = categoryHierarchy.map((c) => ({
  id: c.id,
  label: c.label?.en || c.id,
}));

function SellerShopProfile() {
  const dispatch = useDispatch();
  const { toast } = useToast();
  const { shop, isLoading } = useSelector((state) => state.sellerShop);
  const { user } = useSelector((state) => state.auth);

  // Form states
  const [shopName, setShopName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(SHOP_CATEGORIES[0]?.id || "graduation_suits");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  // Location states
  const [region, setRegion] = useState("");
  const [city, setCity] = useState("");
  const [subCity, setSubCity] = useState("");
  const [kebele, setKebele] = useState("");
  const [address, setAddress] = useState("");

  // Social link states
  const [telegram, setTelegram] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [facebook, setFacebook] = useState("");

  // Upload states
  const [logoFile, setLogoFile] = useState(null);
  const [logoUrl, setLogoUrl] = useState("");
  const [logoLoading, setLogoLoading] = useState(false);

  const [bannerFile, setBannerFile] = useState(null);
  const [bannerUrl, setBannerUrl] = useState("");
  const [bannerLoading, setBannerLoading] = useState(false);

  // Manager (owner) profile photo → stored on User.sellerInfo.profileImage
  const [photoFile, setPhotoFile] = useState(null);
  const [photoUrl, setPhotoUrl] = useState("");
  const [photoLoading, setPhotoLoading] = useState(false);

  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    dispatch(fetchShopProfile());
  }, [dispatch]);

  // Load shop data into form states
  useEffect(() => {
    if (shop) {
      setShopName(shop.shopName || "");
      setDescription(shop.description || "");
      // Accept stored category if it's a known id; else default to first
      setCategory(
        SHOP_CATEGORIES.some((c) => c.id === shop.category)
          ? shop.category
          : SHOP_CATEGORIES[0]?.id || "graduation_suits"
      );
      setPhone(shop.phone || "");
      setEmail(shop.email || "");
      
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
      // Manager photo lives on the populated seller (sellerId) doc
      setPhotoUrl(shop.sellerId?.sellerInfo?.profileImage || "");
    }
  }, [shop]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!shopName || !phone || !description || !region || !city || !address) {
      toast({
        title: "Missing Required Fields",
        description: "Please fill out Shop Name, Phone, Description, Region, City, and Address to publish your shop profile.",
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
        location: {
          region,
          city,
          subCity,
          kebele,
          address,
        },
        socialLinks: {
          telegram,
          whatsapp,
          facebook,
        },
      };

      const result = await dispatch(updateShopProfile(payload)).unwrap();
      if (result?.success) {
        toast({
          title: "Storefront Published!",
          description: "Your shop profile was successfully updated and is now active.",
        });
        
        // Refresh shop profile and user auth check so that status changes from pending -> active instantly on frontend
        dispatch(fetchShopProfile());
        dispatch(checkAuth());
      }
    } catch (err) {
      toast({
        title: "Update Failed",
        description: err?.message || "Something went wrong while saving your shop profile.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 p-6">
        <Skeleton className="h-12 w-1/3 bg-gray-100" />
        <Skeleton className="h-64 w-full bg-gray-100 rounded-2xl" />
        <div className="grid grid-cols-2 gap-6">
          <Skeleton className="h-80 bg-gray-100 rounded-xl" />
          <Skeleton className="h-80 bg-gray-100 rounded-xl" />
        </div>
      </div>
    );
  }

  const isPending = shop?.verificationStatus === "pending" || shop?.status === "pending";

  return (
    <div className="space-y-6 animate-fade-in p-6">
      <div className="pb-4 border-b border-gray-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-3xl font-extrabold text-[#0f172a] tracking-tight">
              Shop Settings & Branding
            </h1>
            {shop?.verificationStatus === "verified" && <VerifiedBadge size="md" />}
          </div>
          <p className="text-gray-400 font-semibold text-xs mt-1">
            Configure your professional public storefront banner, contact details, and location.
          </p>
        </div>
        {isPending && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-lg p-3 text-xs max-w-md shadow-sm">
            <span className="font-bold uppercase tracking-wider block mb-1">⚠️ Shop Setup Required</span>
            Your storefront is currently awaiting admin approval. Complete your banner, logo, description, and location information to speed up the review process. You'll be able to publish products once approved!
          </div>
        )}
        {shop?.verificationStatus === "rejected" && (
          <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-3 text-xs max-w-md shadow-sm">
            <span className="font-bold uppercase tracking-wider block mb-1">❌ Shop Rejected</span>
            {shop?.rejectionReason && (
              <span className="block">Reason: {shop.rejectionReason}</span>
            )}
            <span className="block mt-2">Please update your shop details and resubmit for review.</span>
          </div>
        )}
        {shop?.verificationStatus === "verified" && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg p-3 text-xs max-w-md shadow-sm">
            <span className="font-bold uppercase tracking-wider block mb-1">✓ Shop Verified</span>
            Your shop has been approved! You can now add products and start selling on StarGebeya.
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* LEFT COLUMN: BRANDING AND MEDIA */}
        <div className="lg:col-span-1 space-y-6">

          {/* MANAGER PROFILE PHOTO CARD */}
          <Card className="border border-slate-100 bg-white rounded-2xl shadow-sm overflow-hidden">
            <CardHeader className="border-b border-slate-50 bg-slate-50/50 py-4">
              <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <UserCircle className="w-5 h-5 text-blue-600" />
                Manager Profile Photo
              </CardTitle>
              <CardDescription className="text-xs">
                A friendly face builds buyer trust. Shown on your dashboard.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              {photoUrl ? (
                <div className="flex items-center gap-4 p-3 border border-slate-100 rounded-xl bg-slate-50/50">
                  <img
                    src={photoUrl}
                    alt="Manager"
                    className="w-16 h-16 rounded-full object-cover border-2 border-blue-100 shadow-sm bg-white"
                  />
                  <div className="flex-1 text-xs">
                    <span className="text-emerald-600 font-bold block">✓ Photo set</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPhotoUrl("")}
                    className="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded-lg transition"
                    title="Remove photo"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              ) : (
                <ProductImageUpload
                  imageFile={photoFile}
                  setImageFile={setPhotoFile}
                  imageLoadingState={photoLoading}
                  setImageLoadingState={setPhotoLoading}
                  uploadedImageUrl={photoUrl}
                  setUploadedImageUrl={setPhotoUrl}
                  isCustomStyling={true}
                />
              )}
            </CardContent>
          </Card>

          {/* LOGO & BANNER CARD */}
          <Card className="border border-gray-100 bg-white rounded-2xl shadow-sm overflow-hidden">
            <CardHeader className="border-b border-gray-50 bg-slate-50/50 py-4">
              <CardTitle className="text-lg font-bold text-[#0f172a] flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-blue-600" />
                Store Branding Assets
              </CardTitle>
              <CardDescription className="text-xs">
                Upload premium visual files to verify authenticity and trust.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              
              {/* LOGO UPLOAD */}
              <div>
                <Label className="text-xs font-bold uppercase text-gray-500 tracking-wider">
                  Shop Logo (Square 1:1) <span className="text-blue-600">*</span>
                </Label>
                {logoUrl && (
                  <div className="mt-2 flex items-center gap-4 p-3 border border-gray-100 rounded-xl bg-gray-50/50">
                    <img 
                      src={logoUrl} 
                      alt="Shop Logo" 
                      className="w-16 h-16 rounded-xl object-cover border shadow-sm bg-white" 
                    />
                    <div className="flex-1 text-xs">
                      <span className="text-emerald-600 font-bold block">✓ Logo Configured</span>
                    </div>
                    <button 
                      type="button" 
                      onClick={() => setLogoUrl("")}
                      className="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded-lg transition"
                      title="Remove logo"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                )}
                {!logoUrl && (
                  <ProductImageUpload
                    imageFile={logoFile}
                    setImageFile={setLogoFile}
                    imageLoadingState={logoLoading}
                    setImageLoadingState={setLogoLoading}
                    uploadedImageUrl={logoUrl}
                    setUploadedImageUrl={setLogoUrl}
                    isCustomStyling={true}
                  />
                )}
              </div>

              {/* BANNER UPLOAD */}
              <div className="pt-4 border-t border-gray-100">
                <Label className="text-xs font-bold uppercase text-gray-500 tracking-wider">
                  Storefront Banner Image (Wide 16:9) <span className="text-blue-600">*</span>
                </Label>
                {bannerUrl && (
                  <div className="mt-2 p-3 border border-gray-100 rounded-xl bg-gray-50/50">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-emerald-600 text-xs font-bold flex-1">✓ Banner Configured</span>
                      <button 
                        type="button" 
                        onClick={() => setBannerUrl("")}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded-lg transition"
                        title="Remove banner"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                    <img 
                      src={bannerUrl} 
                      alt="Shop Banner" 
                      className="w-full h-24 rounded-lg object-cover border shadow-sm bg-white" 
                    />
                  </div>
                )}
                {!bannerUrl && (
                  <ProductImageUpload
                    imageFile={bannerFile}
                    setImageFile={setBannerFile}
                    imageLoadingState={bannerLoading}
                    setImageLoadingState={setBannerLoading}
                    uploadedImageUrl={bannerUrl}
                    setUploadedImageUrl={setBannerUrl}
                    isCustomStyling={true}
                  />
                )}
              </div>

            </CardContent>
          </Card>

          {/* SOCIAL CHANNELS */}
          <Card className="border border-gray-100 bg-white rounded-2xl shadow-sm">
            <CardHeader className="border-b border-gray-50 bg-slate-50/50 py-4">
              <CardTitle className="text-lg font-bold text-[#0f172a] flex items-center gap-2">
                <Store className="w-5 h-5 text-blue-600" />
                Customer Contact Channels
              </CardTitle>
              <CardDescription className="text-xs">
                Direct buyers to your messaging or profile accounts.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="space-y-1">
                <Label htmlFor="telegram" className="text-xs font-bold text-gray-600 flex items-center gap-2">
                  <Send className="w-4 h-4 text-sky-500" /> Telegram Username
                </Label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs text-gray-400 font-bold">@</span>
                  <Input 
                    id="telegram" 
                    value={telegram}
                    onChange={(e) => setTelegram(e.target.value)}
                    placeholder="my_shop_telegram" 
                    className="pl-7"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor="whatsapp" className="text-xs font-bold text-gray-600 flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-emerald-500" /> WhatsApp Number
                </Label>
                <Input 
                  id="whatsapp" 
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="+251912345678" 
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="facebook" className="text-xs font-bold text-gray-600 flex items-center gap-2">
                  <Facebook className="w-4 h-4 text-blue-600" /> Facebook Page Handle
                </Label>
                <Input 
                  id="facebook" 
                  value={facebook}
                  onChange={(e) => setFacebook(e.target.value)}
                  placeholder="facebook.com/myshop" 
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* MIDDLE & RIGHT COLUMNS: DETAILS AND LOCATION */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* PROFILE DETAILS CARD */}
          <Card className="border border-gray-100 bg-white rounded-2xl shadow-sm">
            <CardHeader className="border-b border-gray-50 bg-slate-50/50 py-4">
              <CardTitle className="text-lg font-bold text-[#0f172a] flex items-center gap-2">
                <Info className="w-5 h-5 text-blue-600" />
                Storefront Profile Details
              </CardTitle>
              <CardDescription className="text-xs">
                Provide rich details about your suits, materials, and graduation specialties.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label htmlFor="shopName" className="text-xs font-bold text-gray-600">
                    Tailoring / Shop Name <span className="text-blue-600">*</span>
                  </Label>
                  <Input 
                    id="shopName" 
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="e.g. Bespoke Tailoring Addis" 
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="category" className="text-xs font-bold text-gray-600">
                    Specialized Catalog
                  </Label>
                  <select
                    id="category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {SHOP_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>{c.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label htmlFor="phone" className="text-xs font-bold text-gray-600">
                    Business Phone Number <span className="text-blue-600">*</span>
                  </Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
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
                <div className="space-y-1">
                  <Label htmlFor="email" className="text-xs font-bold text-gray-600">
                    Official Business Email
                  </Label>
                  <Input 
                    id="email" 
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="contact@myshop.com" 
                  />
                </div>
              </div>

              <div className="space-y-1 pt-2">
                <Label htmlFor="description" className="text-xs font-bold text-gray-600">
                  Business Description / Suit Specialty <span className="text-blue-600">*</span>
                </Label>
                <Textarea 
                  id="description" 
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Provide a detailed, professional description of your tailoring services, custom suit fitting times, fabric qualities, and special graduation packages..."
                  className="min-h-[120px] resize-none"
                  required
                />
              </div>
            </CardContent>
          </Card>

          {/* PHYSICAL LOCATION CARD */}
          <Card className="border border-gray-100 bg-white rounded-2xl shadow-sm">
            <CardHeader className="border-b border-gray-50 bg-slate-50/50 py-4">
              <CardTitle className="text-lg font-bold text-[#0f172a] flex items-center gap-2">
                <MapPin className="w-5 h-5 text-blue-600" />
                Physical Shop Location (Ethiopia)
              </CardTitle>
              <CardDescription className="text-xs">
                Where can graduation students come for fitting and fabric selection?
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label htmlFor="region" className="text-xs font-bold text-gray-600">
                    Region / State <span className="text-blue-600">*</span>
                  </Label>
                  <Input 
                    id="region" 
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    placeholder="e.g. Addis Ababa" 
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="city" className="text-xs font-bold text-gray-600">
                    City <span className="text-blue-600">*</span>
                  </Label>
                  <Input 
                    id="city" 
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Addis Ababa" 
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label htmlFor="subCity" className="text-xs font-bold text-gray-600">
                    Sub-City
                  </Label>
                  <Input 
                    id="subCity" 
                    value={subCity}
                    onChange={(e) => setSubCity(e.target.value)}
                    placeholder="e.g. Bole" 
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="kebele" className="text-xs font-bold text-gray-600">
                    Kebele / Woreda
                  </Label>
                  <Input 
                    id="kebele" 
                    value={kebele}
                    onChange={(e) => setKebele(e.target.value)}
                    placeholder="e.g. 03" 
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="address" className="text-xs font-bold text-gray-600">
                  Street Address / Fitting Room Details <span className="text-blue-600">*</span>
                </Label>
                <Input 
                  id="address" 
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. Bole Road, Mafi Mall 2nd Floor Room 204" 
                  required
                />
              </div>
            </CardContent>
          </Card>

          {/* ACTION BUTTON */}
          <div className="flex justify-end pt-2">
            <Button
              type="submit"
              disabled={isSaving || logoLoading || bannerLoading}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-8 py-6 rounded-xl flex gap-2 items-center shadow-lg shadow-blue-500/20 transform transition-all active:scale-95 duration-100"
            >
              <Save className="w-5 h-5" />
              <span>{isSaving ? "Publishing Storefront..." : "Publish & Activate Storefront"}</span>
            </Button>
          </div>
        </div>

      </form>
    </div>
  );
}

export default SellerShopProfile;
