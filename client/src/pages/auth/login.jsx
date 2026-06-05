import CommonForm from "@/components/common/form";
import { useToast } from "@/components/ui/use-toast";
import OtpVerify from "@/components/auth/otp-verify";
import { loginFormControls } from "@/config";
import { loginUser } from "@/store/auth-slice";
import { useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";

const initialState = {
  email: "",
  password: "",
};

function AuthLogin() {
  const [formData, setFormData] = useState(initialState);
  const [verifyStep, setVerifyStep] = useState({ active: false, email: "" });
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { toast } = useToast();

  function onSubmit(event) {
    event.preventDefault();

    dispatch(loginUser(formData)).then((result) => {
      if (loginUser.fulfilled.match(result)) {
        const payload = result.payload;

        // Email not verified — show the OTP step.
        if (payload?.verificationRequired) {
          setVerifyStep({ active: true, email: payload.email });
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

  function handleVerified(payload) {
    if (payload?.requiresPasswordChange) {
      navigate("/seller/change-password");
    }
    // Otherwise the auth state is set; CheckAuth redirects to the role dashboard.
  }

  if (verifyStep.active) {
    return (
      <OtpVerify
        email={verifyStep.email}
        onBack={() => setVerifyStep({ active: false, email: "" })}
        onVerified={handleVerified}
      />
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
            className="font-medium ml-2 text-blue-600 hover:underline"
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
      <div className="text-center">
        <Link
          to="/auth/forgot-password"
          className="text-sm font-semibold text-blue-600 hover:underline"
        >
          Forgot password?
        </Link>
      </div>
    </div>
  );
}

export default AuthLogin;
