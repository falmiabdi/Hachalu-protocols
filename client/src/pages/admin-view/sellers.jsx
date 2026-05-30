import React, { useState, useEffect } from "react";
import { Store, UserPlus, Check, Ban } from "lucide-react";
import { useDispatch } from "react-redux";
import { registerUser } from "@/store/auth-slice";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import axios from "axios";

function AdminSellers() {
  const [openRegisterSheet, setOpenRegisterSheet] = useState(false);
  const dispatch = useDispatch();
  const { toast } = useToast();
  const [businessName, setBusinessName] = useState("");
  const [sellerEmail, setSellerEmail] = useState("");
  const [sellerPassword, setSellerPassword] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const handleCreateSeller = async () => {
    if (!businessName || !sellerEmail || !sellerPassword) {
      toast({ title: "All fields are required", variant: "destructive" });
      return;
    }
    try {
      setIsCreating(true);
      await dispatch(registerUser({
        userName: businessName,
        email: sellerEmail,
        password: sellerPassword,
        role: "seller",
        businessName,
      })).unwrap();
      toast({ title: "Seller account created successfully" });
      setOpenRegisterSheet(false);
      setBusinessName("");
      setSellerEmail("");
      setSellerPassword("");
      fetchShops();
    } catch (err) {
      toast({ title: err?.message || "Seller registration failed", variant: "destructive" });
    } finally {
      setIsCreating(false);
    }
  };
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
          <p className="text-gray-400 font-semibold text-xs mt-1">Register and manage suit vendors and tailoring businesses.</p>
        </div>
        <Button onClick={() => setOpenRegisterSheet(true)} className="bg-orange-600 hover:bg-orange-700 text-white font-bold flex gap-2 items-center rounded-lg shadow-md">
          <UserPlus className="w-5 h-5" />
          <span>Register Seller</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {loading ? (
          <p>Loading sellers...</p>
        ) : (
          sellers.map((seller) => (
            <Card key={seller._id} className="overflow-hidden border border-gray-100 bg-white rounded-xl shadow-sm hover:shadow-md transition-all">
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
                  <span className={`px-3 py-1 rounded-full text-xxs font-black uppercase ${
                    seller.status === "active" ? "bg-green-50 text-green-600 border border-green-100" :
                    seller.status === "pending" ? "bg-amber-50 text-amber-600 border border-amber-100" :
                    "bg-red-50 text-red-600 border border-red-100"
                  }`}>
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

      <Sheet open={openRegisterSheet} onOpenChange={setOpenRegisterSheet}>
        <SheetContent side="right" className="w-[400px] sm:w-[540px]">
          <SheetHeader>
            <SheetTitle>Register New Seller</SheetTitle>
          </SheetHeader>
          <div className="py-6 space-y-4">
            <div className="space-y-2">
              <Label>Business Name</Label>
              <Input placeholder="Enter business name" value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input type="email" placeholder="Enter email address" value={sellerEmail} onChange={(e) => setSellerEmail(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Initial Password</Label>
              <Input type="password" placeholder="Create temporary password" value={sellerPassword} onChange={(e) => setSellerPassword(e.target.value)} />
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
