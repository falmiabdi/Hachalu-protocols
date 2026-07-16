import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { verifyTwoFactor, resendOtp } from "@/store/auth-slice";
import { Loader2, MailCheck } from "lucide-react";

/**
 * Email-OTP verification step. Shared by login and registration.
 * Props:
 *   email        – address the code was sent to
 *   onBack       – return to the previous step
 *   onVerified(payload) – optional; called after a successful verify
 *   verifyAction – thunk dispatched to verify the code
 *                  (default: verifyTwoFactor, the login/2FA flow)
 *   resendAction – thunk dispatched to resend the code (default: resendOtp)
 *   successTitle – toast shown on success (parent controls what happens next)
 */
export default function OtpVerify({
  email,
  onBack,
  onVerified,
  verifyAction = verifyTwoFactor,
  resendAction = resendOtp,
  successTitle = "Email verified — welcome to Hachaaluu Protocols!",
}) {
  const dispatch = useDispatch();
  const { toast } = useToast();
  const [code, setCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [cooldown, setCooldown] = useState(60); // resend allowed after 60s

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => (c > 0 ? c - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const handleVerify = (e) => {
    e.preventDefault();
    setVerifying(true);
    dispatch(verifyAction({ email, code }))
      .then((result) => {
        if (verifyAction.fulfilled.match(result) && result.payload?.success) {
          toast({ title: result.payload?.message || successTitle });
          onVerified?.(result.payload);
        } else {
          toast({
            title: result.payload?.message || "Verification failed.",
            variant: "destructive",
          });
        }
      })
      .finally(() => setVerifying(false));
  };

  const handleResend = () => {
    if (cooldown > 0) return;
    dispatch(resendAction({ email })).then(() => {
      toast({ title: "A new code has been sent." });
      setCooldown(60);
    });
  };

  return (
    <div className="mx-auto w-full max-w-md space-y-6">
      <div className="text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
          <MailCheck className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Verify your email</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Enter the 6-digit code sent to <span className="font-semibold">{email}</span>.
        </p>
      </div>
      <form onSubmit={handleVerify} className="space-y-4">
        <div className="space-y-1.5">
          <Label>Verification code</Label>
          <Input
            inputMode="numeric"
            maxLength={6}
            placeholder="••••••"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            className="text-center text-lg tracking-[0.5em]"
            required
          />
        </div>
        <Button
          type="submit"
          disabled={verifying || code.length < 6}
          className="w-full bg-blue-600 hover:bg-blue-700"
        >
          {verifying && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Verify & Continue
        </Button>
        <div className="flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={onBack}
            className="font-semibold text-slate-500 hover:underline"
          >
            Back
          </button>
          <button
            type="button"
            onClick={handleResend}
            disabled={cooldown > 0}
            className="font-semibold text-blue-600 hover:underline disabled:text-slate-400 disabled:no-underline"
          >
            {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
          </button>
        </div>
      </form>
    </div>
  );
}
