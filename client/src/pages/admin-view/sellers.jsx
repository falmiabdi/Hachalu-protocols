import React, { useState } from "react";
import { Store, UserPlus, Check, X, Ban } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function AdminSellers() {
  const [openRegisterSheet, setOpenRegisterSheet] = useState(false);
  const [sellers, setSellers] = useState([
    { id: 1, name: "EtSuit (Local)", email: "contact@etsuit.com", status: "active", category: "Graduation Suits" },
    { id: 2, name: "Addis Tailors", email: "info@addistailors.com", status: "pending", category: "Tailoring Services" }
  ]);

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
        {sellers.map((seller) => (
          <Card key={seller.id} className="overflow-hidden border border-gray-100 bg-white rounded-xl shadow-sm hover:shadow-md transition-all">
            <CardContent className="p-6 flex flex-row items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-orange-50 text-orange-600 rounded-xl">
                  <Store className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-[#171e2b]">{seller.name}</h3>
                  <p className="text-xxs text-gray-400 font-semibold mt-1">{seller.email} • {seller.category}</p>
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
                  <Button size="sm" variant="outline" className="text-green-600 border-green-200 hover:bg-green-50">
                    <Check className="w-4 h-4 mr-1" /> Approve
                  </Button>
                )}
                {seller.status === "active" && (
                  <Button size="sm" variant="outline" className="text-red-600 border-red-200 hover:bg-red-50">
                    <Ban className="w-4 h-4 mr-1" /> Deactivate
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Sheet open={openRegisterSheet} onOpenChange={setOpenRegisterSheet}>
        <SheetContent side="right" className="w-[400px] sm:w-[540px]">
          <SheetHeader>
            <SheetTitle>Register New Seller</SheetTitle>
          </SheetHeader>
          <div className="py-6 space-y-4">
            <div className="space-y-2">
              <Label>Business Name</Label>
              <Input placeholder="Enter business name" />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input type="email" placeholder="Enter email address" />
            </div>
            <div className="space-y-2">
              <Label>Initial Password</Label>
              <Input type="password" placeholder="Create temporary password" />
            </div>
            <Button className="w-full bg-[#171e2b] text-white">Create Seller Account</Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

export default AdminSellers;
