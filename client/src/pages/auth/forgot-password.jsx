import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { forgotPassword, resetPassword } from "@/store/auth-slice";
import { Loader2, KeyRound, Eye, EyeOff, Check, X } from "lucide-react";

// Mirror of the server-side strong-password policy (live checklist).
const rules = [
  { key: "len", label: "At least 8 characters", test: (p) => p.length >= 8 },
  { key: "upper", label: "One uppercase letter", test: (p) => /[A-Z]/.test(p) },
  { key: "lower", label: "One lowercase letter", test: (p) => /[a-z]/.test(p) },
  { key: "num", label: "One number", test: (p) => /[0-9]/.test(p) },
  { key: "special", label: "One special character", test: (p) => /[^A-Za-z0-9]/.test(p) },
];

export default function ForgotPassword() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [step, setStep] = useState(1); // 1 = email, 2 = code + new password
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => (c > 0 ? c - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const allRulesPass = rules.every((r) => r.test(pw));

  const requestCode = async (e) => {
    e?.preventDefault();
    if (!email) return;
    setLoading(true);
    try {
      await dispatch(forgotPassword({ email })).unwrap();
      toast({ title: "If that email exists, a reset code has been sent." });
      setStep(2);
      setCooldown(60);
    } catch (err) {
      toast({ title: err?.message || "Request failed.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const submitReset = async (e) => {
    e.preventDefault();
    if (!allRulesPass) {
      toast({ title: "Password doesn't meet all requirements.", variant: "destructive" });
      return;
    }
    if (pw !== confirm) {
      toast({ title: "Passwords do not match.", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const res = await dispatch(
        resetPassword({ email, code, newPassword: pw, confirmPassword: confirm })
      ).unwrap();
      toast({ title: res?.message || "Password reset. Please log in." });
      navigate("/auth/login");
    } catch (err) {
      toast({ title: err?.message || "Reset failed.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md space-y-6">
      <div className="text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
          <KeyRound className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Reset your password</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {step === 1
            ? "Enter your account email and we'll send a reset code."
            : `Enter the code sent to ${email} and choose a new password.`}
        </p>
      </div>

      {step === 1 ? (
        <form onSubmit={requestCode} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Email</Label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>
          <Button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700">
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Send reset code
          </Button>
        </form>
      ) : (
        <form onSubmit={submitReset} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Reset code</Label>
            <Input
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="••••••"
              className="text-center text-lg tracking-[0.5em]"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label>New password</Label>
            <div className="relative">
              <Input
                type={showPw ? "text" : "password"}
                value={pw}
                onChange={(e) => setPw(e.target.value)}
                className="pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground"
                aria-label={showPw ? "Hide password" : "Show password"}
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Live strength checklist */}
          <ul className="grid grid-cols-1 gap-1 rounded-lg bg-slate-50 p-3 sm:grid-cols-2">
            {rules.map((r) => {
              const ok = r.test(pw);
              return (
                <li key={r.key} className={`flex items-center gap-1.5 text-xs font-medium ${ok ? "text-emerald-600" : "text-slate-400"}`}>
                  {ok ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                  {r.label}
                </li>
              );
            })}
          </ul>

          <div className="space-y-1.5">
            <Label>Confirm new password</Label>
            <Input
              type={showPw ? "text" : "password"}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
            />
            {confirm && confirm !== pw && (
              <p className="text-xs font-semibold text-red-500">Passwords do not match.</p>
            )}
          </div>

          <Button
            type="submit"
            disabled={loading || code.length < 6 || !allRulesPass || pw !== confirm}
            className="w-full bg-blue-600 hover:bg-blue-700"
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Reset password
          </Button>

          <div className="flex items-center justify-between text-xs">
            <button type="button" onClick={() => setStep(1)} className="font-semibold text-slate-500 hover:underline">
              Change email
            </button>
            <button
              type="button"
              onClick={requestCode}
              disabled={cooldown > 0}
              className="font-semibold text-blue-600 hover:underline disabled:text-slate-400 disabled:no-underline"
            >
              {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
            </button>
          </div>
        </form>
      )}

      <div className="text-center">
        <Link to="/auth/login" className="text-sm font-semibold text-blue-600 hover:underline">
          Back to sign in
        </Link>
      </div>
    </div>
  );
}
