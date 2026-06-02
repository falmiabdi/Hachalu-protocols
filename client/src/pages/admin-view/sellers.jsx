import { Store, UserPlus, Check, Ban, AlertCircle } from "lucide-react";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import axios from "axios";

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

function AdminSellers() {
  const [openRegisterSheet, setOpenRegisterSheet] = useState(false);
  const { toast } = useToast();
  const [businessName, setBusinessName] = useState("");
  const [sellerEmail, setSellerEmail] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [formError, setFormError] = useState("");
  const [errorField, setErrorField] = useState(null);
  const [sellers, setSellers] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchShops = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/admin/shops`, {
        withCredentials: true,
      });
      if (res.data?.success) {
        setSellers(res.data.shops);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShops();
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
    if (!open) {
      resetRegisterForm();
    }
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
        {
          withCredentials: true,
        }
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
        fetchShops();
      }
    } catch (e) {
      console.error("Failed to update status", e);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in p-6">
      <div className="pb-4 border-b border-gray-100 flex flex-row justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-[#171e2b] tracking-tight">Seller Management</h1>
          <p className="text-gray-400 font-semibold text-xs mt-1">
            Register and manage suit vendors and tailoring businesses.
          </p>
        </div>
        <Button
          onClick={() => handleOpenRegisterSheet(true)}
          className="bg-orange-600 hover:bg-orange-700 text-white font-bold flex gap-2 items-center rounded-lg shadow-md"
        >
          <UserPlus className="w-5 h-5" />
          <span>Register Seller</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {loading ? (
          <p>Loading sellers...</p>
        ) : (
          sellers.map((seller) => (
            <Card
              key={seller._id}
              className="overflow-hidden border border-gray-100 bg-white rounded-xl shadow-sm hover:shadow-md transition-all"
            >
              <CardContent className="p-6 flex flex-row items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-orange-50 text-orange-600 rounded-xl">
                    <Store className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm text-[#171e2b]">{seller.shopName}</h3>
                    <p className="text-xxs text-gray-400 font-semibold mt-1">
                      {seller.sellerId?.email} • {seller.sellerCategory || "Uncategorized"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`px-3 py-1 rounded-full text-xxs font-black uppercase ${
                      seller.status === "active"
                        ? "bg-green-50 text-green-600 border border-green-100"
                        : seller.status === "pending"
                          ? "bg-amber-50 text-amber-600 border border-amber-100"
                          : "bg-red-50 text-red-600 border border-red-100"
                    }`}
                  >
                    {seller.status}
                  </span>
                  {seller.status === "pending" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-green-600 border-green-200 hover:bg-green-50"
                      onClick={() => handleUpdateStatus(seller._id, "active")}
                    >
                      <Check className="w-4 h-4 mr-1" /> Approve
                    </Button>
                  )}
                  {seller.status === "active" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-red-600 border-red-200 hover:bg-red-50"
                      onClick={() => handleUpdateStatus(seller._id, "inactive")}
                    >
                      <Ban className="w-4 h-4 mr-1" /> Deactivate
                    </Button>
                  )}
                  {seller.status === "inactive" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-green-600 border-green-200 hover:bg-green-50"
                      onClick={() => handleUpdateStatus(seller._id, "active")}
                    >
                      <Check className="w-4 h-4 mr-1" /> Activate
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <Sheet open={openRegisterSheet} onOpenChange={handleOpenRegisterSheet}>
        <SheetContent side="right" className="w-[400px] sm:w-[540px]">
          <SheetHeader>
            <SheetTitle>Register New Seller</SheetTitle>
            <SheetDescription>
              Enter the business name and email. If the email is already registered, you will see an
              error and can pick a different one.
            </SheetDescription>
          </SheetHeader>
          <div className="py-6 space-y-4">
            {formError && (
              <div
                role="alert"
                className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg text-sm flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <p>{formError}</p>
              </div>
            )}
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
              {errorField === "email" && (
                <p className="text-xs text-red-600 font-medium">
                  This email cannot be used. Try another address or find the existing seller in the
                  list.
                </p>
              )}
            </div>
            <Button
              className="w-full bg-[#171e2b] text-white"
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
