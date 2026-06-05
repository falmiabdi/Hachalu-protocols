import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAllAdmins, createAdminUser } from "@/store/superadmin/platform-slice";
import { UserPlus, Key, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/use-toast";

function SuperAdminAdmins() {
  const dispatch = useDispatch();
  const { toast } = useToast();
  const { admins, isLoading } = useSelector((state) => state.superadminPlatform);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ userName: "", email: "", password: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    dispatch(fetchAllAdmins());
  }, [dispatch]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await dispatch(createAdminUser(form)).unwrap();
      toast({ title: `Admin '${form.userName}' created` });
      setOpen(false);
      setForm({ userName: "", email: "", password: "" });
      dispatch(fetchAllAdmins());
    } catch (err) {
      toast({
        title: "Could not create admin",
        variant: "destructive",
        description: err?.message || "Try a different email.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="pb-4 border-b border-gray-100 flex flex-row justify-between items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-[#0f172a] tracking-tight">System Staff</h1>
          <p className="text-gray-400 font-semibold text-xs mt-1">Create administrators and audit master authorization roles.</p>
        </div>
        <Button onClick={() => setOpen(true)} className="bg-blue-600 text-white hover:bg-blue-700 font-bold flex gap-2 items-center rounded-lg shadow-md">
          <UserPlus className="w-5 h-5" />
          <span>New Admin</span>
        </Button>
      </div>

      {isLoading && admins.length === 0 ? (
        <Skeleton className="h-64 bg-gray-200" />
      ) : admins.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-400">
          No admins yet. Create the first one.
        </div>
      ) : (
        <div className="space-y-4">
          {admins.map((admin) => (
            <Card
              key={admin._id}
              className="overflow-hidden border border-gray-100 bg-white rounded-xl shadow-sm hover:shadow-md transition-all duration-300"
            >
              <CardContent className="p-6 flex flex-row items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                    <Key className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm text-[#0f172a]">{admin.userName}</h3>
                    <p className="text-[11px] text-gray-400 font-semibold mt-1">{admin.email}</p>
                  </div>
                </div>
                <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase ${
                  admin.role === "superadmin"
                    ? "bg-red-50 text-red-600 border border-red-100"
                    : "bg-blue-50 text-blue-700 border border-blue-100"
                }`}>
                  {admin.role}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create admin modal */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4">
              <h3 className="font-bold text-slate-900">Create New Admin</h3>
              <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Username</Label>
                <Input value={form.userName} onChange={(e) => set("userName", e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label>Temporary Password</Label>
                <Input type="text" value={form.password} onChange={(e) => set("password", e.target.value)} required minLength={8} />
                <p className="text-[11px] text-slate-400">Share securely; they can change it after login.</p>
              </div>
              <Button type="submit" disabled={saving} className="w-full bg-blue-600 hover:bg-blue-700">
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Admin
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default SuperAdminAdmins;
