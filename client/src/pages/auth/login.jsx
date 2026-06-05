import CommonForm from "@/components/common/form";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginFormControls } from "@/config";
import { loginUser, verifyTwoFactor } from "@/store/auth-slice";
import { useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { Loader2, ShieldCheck } from "lucide-react";

const initialState = {
  email: "",
  password: "",
};

function AuthLogin() {
  const [formData, setFormData] = useState(initialState);
  const [twoFactor, setTwoFactor] = useState({ required: false, email: "", code: "" });
  const [verifying, setVerifying] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { toast } = useToast();

  function onSubmit(event) {
    event.preventDefault();

    dispatch(loginUser(formData)).then((result) => {
      if (loginUser.fulfilled.match(result)) {
        const payload = result.payload;

        // Admin/superadmin: an OTP was emailed — show the verification step.
        if (payload?.twoFactorRequired) {
          setTwoFactor({ required: true, email: payload.email, code: "" });
          toast({ title: payload?.message || "Verification code sent to your email." });
          return;
        }

        if (!payload?.success || !payload?.user) {
          toast({
            title: payload?.message || "Login failed. Check email/password.",
            variant: "destructive",
          });
          return;
        }
        if (payload?.requiresPasswordChange) {
          toast({ title: "Set your new password", description: payload?.message });
          navigate("/seller/change-password");
          return;
        }
        toast({ title: payload?.message || "Logged in successfully." });
        return;
      }

      const message =
        result.payload?.message ||
        "Login failed. Check email/password and that the server is running.";
      toast({ title: message, variant: "destructive" });
    });
  }

  function onVerify(event) {
    event.preventDefault();
    setVerifying(true);
    dispatch(verifyTwoFactor({ email: twoFactor.email, code: twoFactor.code }))
      .then((result) => {
        if (verifyTwoFactor.fulfilled.match(result) && result.payload?.success) {
          toast({ title: "Verified — welcome back." });
        } else {
          toast({
            title: result.payload?.message || "Verification failed.",
            variant: "destructive",
          });
        }
      })
      .finally(() => setVerifying(false));
  }

  if (twoFactor.required) {
    return (
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Two-factor verification
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Enter the 6-digit code sent to <span className="font-semibold">{twoFactor.email}</span>.
          </p>
        </div>
        <form onSubmit={onVerify} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Verification code</Label>
            <Input
              inputMode="numeric"
              maxLength={6}
              placeholder="••••••"
              value={twoFactor.code}
              onChange={(e) => setTwoFactor((t) => ({ ...t, code: e.target.value.replace(/\D/g, "") }))}
              className="text-center text-lg tracking-[0.5em]"
              required
            />
          </div>
          <Button type="submit" disabled={verifying || twoFactor.code.length < 6} className="w-full bg-blue-600 hover:bg-blue-700">
            {verifying && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Verify & Sign In
          </Button>
          <button
            type="button"
            onClick={() => setTwoFactor({ required: false, email: "", code: "" })}
            className="w-full text-center text-xs font-semibold text-slate-500 hover:underline"
          >
            Back to login
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Sign in to your account
        </h1>
        <p className="mt-2">
          Don't have an account
          <Link
            className="font-medium ml-2 text-primary hover:underline"
            to="/auth/register"
          >
            Register
          </Link>
        </p>
      </div>
      <CommonForm
        formControls={loginFormControls}
        buttonText={"Sign In"}
        formData={formData}
        setFormData={setFormData}
        onSubmit={onSubmit}
      />
    </div>
  );
}

export default AuthLogin;
