import CommonForm from "@/components/common/form";
import { useToast } from "@/components/ui/use-toast";
import OtpVerify from "@/components/auth/otp-verify";
import { registerFormControls } from "@/config";
import {
  registerUser,
  verifyRegistration,
  resendRegistrationOtp,
} from "@/store/auth-slice";
import { useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";

const initialBuyerState = {
  userName: "",
  email: "",
  password: "",
};

function AuthRegister() {
  const [buyerFormData, setBuyerFormData] = useState(initialBuyerState);
  const [verifyStep, setVerifyStep] = useState({ active: false, email: "" });

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { toast } = useToast();

  function onSubmit(event) {
    event.preventDefault();

    const payload = { ...buyerFormData, role: "user" };

    dispatch(registerUser(payload)).then((result) => {
      const fulfilled = registerUser.fulfilled.match(result);

      if (fulfilled) {
        if (!result.payload?.success) {
          toast({
            title: result.payload?.message || "Registration failed.",
            variant: "destructive",
          });
          return;
        }

        if (result.payload?.verificationRequired) {
          setVerifyStep({ active: true, email: result.payload.email || payload.email });
          toast({ title: result.payload?.message || "Verify your email to finish." });
          return;
        }

        toast({ title: result.payload?.message || "Registration successful." });
        navigate("/auth/login");
        return;
      }

      toast({
        title: result.payload?.message || "Registration failed.",
        variant: "destructive",
      });
    });
  }

  if (verifyStep.active) {
    return (
      <OtpVerify
        email={verifyStep.email}
        verifyAction={verifyRegistration}
        resendAction={resendRegistrationOtp}
        successTitle="Account created — please log in."
        onBack={() => setVerifyStep({ active: false, email: "" })}
        onVerified={() => {
          navigate("/auth/login");
        }}
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#0f172a]">
          Create Your Account
        </h1>
        <p className="mt-2 text-sm text-gray-600">
          Already have an account?
          <Link
            className="font-bold ml-1 text-orange-600 hover:underline"
            to="/auth/login"
          >
            Login
          </Link>
        </p>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-md p-3 text-sm text-blue-700">
        Join Hachaaluu Protocols to explore and purchase premium products.
      </div>

      <div className="mt-0">
        <CommonForm
          formControls={registerFormControls}
          buttonText="Register"
          formData={buyerFormData}
          setFormData={setBuyerFormData}
          onSubmit={onSubmit}
        />
      </div>
    </div>
  );
}

export default AuthRegister;
