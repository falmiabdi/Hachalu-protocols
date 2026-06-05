import CommonForm from "@/components/common/form";
import { useToast } from "@/components/ui/use-toast";
import OtpVerify from "@/components/auth/otp-verify";
import {
  registerFormControls,
  sellerRegistrationFormControls,
  deliveryAgentRegistrationFormControls,
} from "@/config";
import { registerUser } from "@/store/auth-slice";
import { useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";

const initialBuyerState = {
  userName: "",
  email: "",
  password: "",
};

const initialSellerState = {
  userName: "",
  email: "",
  password: "",
  businessName: "",
  phone: "",
  sellerCategory: "",
  region: "",
  city: "",
};

const initialDeliveryState = {
  userName: "",
  email: "",
  password: "",
  vehicleType: "",
  licenseNumber: "",
  phone: "",
};

function AuthRegister() {
  const [role, setRole] = useState("user"); // user | seller | delivery_agent
  const [buyerFormData, setBuyerFormData] = useState(initialBuyerState);
  const [sellerFormData, setSellerFormData] = useState(initialSellerState);
  const [deliveryFormData, setDeliveryFormData] = useState(initialDeliveryState);
  const [verifyStep, setVerifyStep] = useState({ active: false, email: "" });

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { toast } = useToast();

  function onSubmit(event) {
    event.preventDefault();

    let payload;
    if (role === "user") {
      payload = { ...buyerFormData, role: "user" };
    } else if (role === "seller") {
      payload = { ...sellerFormData, role: "seller" };
    } else if (role === "delivery_agent") {
      payload = { ...deliveryFormData, role: "delivery_agent" };
    }

    if (role === "seller") {
      toast({
        title: "Sellers are registered by admin",
        description:
          "Ask an admin to create your seller account. You will receive login details by email.",
        variant: "destructive",
      });
      return;
    }

    dispatch(registerUser(payload)).then((result) => {
      if (registerUser.fulfilled.match(result)) {
        if (!result.payload?.success) {
          toast({
            title: result.payload?.message || "Registration failed.",
            variant: "destructive",
          });
          return;
        }

        // Account created — verify email via OTP before it activates.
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

  function getRoleFormControls() {
    if (role === "seller") return sellerRegistrationFormControls;
    if (role === "delivery_agent") return deliveryAgentRegistrationFormControls;
    return registerFormControls;
  }

  function getFormData() {
    if (role === "seller") return sellerFormData;
    if (role === "delivery_agent") return deliveryFormData;
    return buyerFormData;
  }

  function setFormData(data) {
    if (role === "seller") setSellerFormData(data);
    else if (role === "delivery_agent") setDeliveryFormData(data);
    else setBuyerFormData(data);
  }

  const roleOptions = [
    { id: "user", label: "Buyer" },
    { id: "seller", label: "Seller" },
    { id: "delivery_agent", label: "Delivery Agent" },
  ];

  if (verifyStep.active) {
    return (
      <OtpVerify
        email={verifyStep.email}
        onBack={() => setVerifyStep({ active: false, email: "" })}
        onVerified={() => {
          // Verified accounts are signed in automatically; CheckAuth redirects.
        }}
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#0f172a]">
          Create Your StarGebeya Account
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

      {/* Role Selection */}
      <div className="mt-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          I am a:
        </label>
        <div className="grid grid-cols-3 gap-2">
          {roleOptions.map((option) => (
            <button
              key={option.id}
              onClick={() => setRole(option.id)}
              className={`py-2 px-3 rounded-md text-sm font-medium transition-colors ${
                role === option.id
                  ? "bg-orange-600 text-white"
                  : "bg-gray-200 text-gray-700 hover:bg-gray-300"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Role Description */}
      <div className="bg-blue-50 border border-blue-200 rounded-md p-3 text-sm text-blue-700">
        {role === "user" && "Join as a buyer to explore and purchase from sellers."}
        {role === "seller" &&
          "Register your shop to start selling. You'll need admin approval before listing products."}
        {role === "delivery_agent" &&
          "Sign up as a delivery partner to earn by delivering orders in your area."}
      </div>

      {/* Registration Form */}
      <div className="mt-0">
        <CommonForm
          formControls={getRoleFormControls()}
          buttonText="Register"
          formData={getFormData()}
          setFormData={setFormData}
          onSubmit={onSubmit}
        />
      </div>
    </div>
  );
}

export default AuthRegister;
