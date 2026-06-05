import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchPlatformConfig, updatePlatformConfig } from "@/store/superadmin/platform-slice";
import { Save, Percent, ShieldCheck, Zap, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/use-toast";

function SuperAdminConfig() {
  const dispatch = useDispatch();
  const { toast } = useToast();
  const { config, isLoading } = useSelector((state) => state.superadminPlatform);

  const [form, setForm] = useState({
    platformFee: 5,
    deliveryFeePercent: 10,
    escrowHoldDays: 3,
    maintenanceMode: false,
    maintenanceMessage: "",
    paymentProviders: { paypal: true, chapa: false, telebirr: false, cod: true },
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    dispatch(fetchPlatformConfig());
  }, [dispatch]);

  // Hydrate controlled form from the loaded config
  useEffect(() => {
    if (config) {
      setForm({
        platformFee: config.commissionSettings?.platformFee ?? 5,
        deliveryFeePercent: config.commissionSettings?.deliveryFeePercent ?? 10,
        escrowHoldDays: config.commissionSettings?.escrowHoldDays ?? 3,
        maintenanceMode: !!config.maintenanceMode,
        maintenanceMessage: config.maintenanceMessage || "",
        paymentProviders: {
          paypal: config.paymentProviders?.paypal ?? true,
          chapa: config.paymentProviders?.chapa ?? false,
          telebirr: config.paymentProviders?.telebirr ?? false,
          cod: config.paymentProviders?.cod ?? true,
        },
      });
    }
  }, [config]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setProvider = (k, v) =>
    setForm((f) => ({ ...f, paymentProviders: { ...f.paymentProviders, [k]: v } }));

  const handleSave = async () => {
    setSaving(true);
    try {
      await dispatch(
        updatePlatformConfig({
          commissionSettings: {
            platformFee: Number(form.platformFee),
            deliveryFeePercent: Number(form.deliveryFeePercent),
            escrowHoldDays: Number(form.escrowHoldDays),
          },
          maintenanceMode: form.maintenanceMode,
          maintenanceMessage: form.maintenanceMessage,
          paymentProviders: form.paymentProviders,
        })
      ).unwrap();
      toast({ title: "Configuration saved" });
      dispatch(fetchPlatformConfig());
    } catch (err) {
      toast({ title: "Save failed", variant: "destructive", description: err?.message });
    } finally {
      setSaving(false);
    }
  };

  if (isLoading && !config) {
    return <Skeleton className="h-64 bg-gray-200" />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="pb-4 border-b border-gray-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#0f172a] tracking-tight">Platform Configuration</h1>
          <p className="text-gray-400 font-semibold text-xs mt-1">Control commissions, escrow, payment providers, and maintenance.</p>
        </div>
        <Button onClick={handleSave} disabled={saving} className="bg-blue-600 text-white hover:bg-blue-700 font-bold flex gap-2 items-center rounded-lg shadow-md">
          <Save className="w-4 h-4" />
          <span>{saving ? "Saving…" : "Save Changes"}</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Fees */}
        <Card className="bg-white border border-gray-100 rounded-2xl shadow-sm">
          <CardHeader className="border-b border-slate-50 pb-4">
            <CardTitle className="text-sm font-extrabold text-[#0f172a] flex items-center gap-2">
              <Percent className="w-5 h-5 text-blue-600" />
              <span>Fees & Revenue Split</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <div>
              <label className="text-xs font-extrabold text-gray-500 uppercase tracking-wider block">Selling Commission (%)</label>
              <input
                type="number"
                value={form.platformFee}
                onChange={(e) => set("platformFee", e.target.value)}
                className="mt-2 w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-[#0f172a]"
              />
              <p className="text-[11px] text-gray-400 font-medium mt-1">Platform share kept from each vendor sale.</p>
            </div>
            <div>
              <label className="text-xs font-extrabold text-gray-500 uppercase tracking-wider block">Delivery Commission (%)</label>
              <input
                type="number"
                value={form.deliveryFeePercent}
                onChange={(e) => set("deliveryFeePercent", e.target.value)}
                className="mt-2 w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-[#0f172a]"
              />
              <p className="text-[11px] text-gray-400 font-medium mt-1">Platform share kept from each delivery agent payout.</p>
            </div>
          </CardContent>
        </Card>

        {/* Maintenance */}
        <Card className="bg-white border border-gray-100 rounded-2xl shadow-sm">
          <CardHeader className="border-b border-slate-50 pb-4">
            <CardTitle className="text-sm font-extrabold text-[#0f172a] flex items-center gap-2">
              <Zap className="w-5 h-5 text-blue-600" />
              <span>Maintenance</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-extrabold text-[#0f172a] block">System Maintenance</label>
                <p className="text-xs text-gray-400 font-medium mt-1">Temporarily block checkout for upgrades.</p>
              </div>
              <Switch checked={form.maintenanceMode} onCheckedChange={(v) => set("maintenanceMode", v)} />
            </div>
            <div>
              <label className="text-xs font-extrabold text-gray-500 uppercase tracking-wider block">Maintenance Message</label>
              <input
                type="text"
                value={form.maintenanceMessage}
                onChange={(e) => set("maintenanceMessage", e.target.value)}
                placeholder="We'll be right back…"
                className="mt-2 w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-[#0f172a]"
              />
            </div>
          </CardContent>
        </Card>

        {/* Escrow */}
        <Card className="bg-white border border-gray-100 rounded-2xl shadow-sm">
          <CardHeader className="border-b border-slate-50 pb-4">
            <CardTitle className="text-sm font-extrabold text-[#0f172a] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-blue-600" />
              <span>Escrow Security</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <label className="text-xs font-extrabold text-gray-500 uppercase tracking-wider block">Escrow Hold Buffer (Days)</label>
            <input
              type="number"
              value={form.escrowHoldDays}
              onChange={(e) => set("escrowHoldDays", e.target.value)}
              className="mt-2 w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-[#0f172a]"
            />
            <p className="text-[11px] text-gray-400 font-medium mt-1">Days before a seller can claim earnings after delivery confirmation.</p>
          </CardContent>
        </Card>

        {/* Payment providers */}
        <Card className="bg-white border border-gray-100 rounded-2xl shadow-sm">
          <CardHeader className="border-b border-slate-50 pb-4">
            <CardTitle className="text-sm font-extrabold text-[#0f172a] flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-blue-600" />
              <span>Payment Providers</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-3">
            {[
              { key: "paypal", label: "PayPal" },
              { key: "chapa", label: "Chapa" },
              { key: "telebirr", label: "Telebirr" },
              { key: "cod", label: "Cash on Delivery" },
            ].map((p) => (
              <div key={p.key} className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#0f172a]">{p.label}</span>
                <Switch
                  checked={form.paymentProviders[p.key]}
                  onCheckedChange={(v) => setProvider(p.key, v)}
                />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default SuperAdminConfig;
