import CommonForm from "@/components/common/form";
import { useToast } from "@/components/ui/use-toast";
import { registerFormControls, sellerFormElements } from "@/config";
import { registerUser } from "@/store/auth-slice";
import { useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const initialUserState = {
  userName: "",
  email: "",
  password: "",
};

const initialSellerState = {
  fullName: "",
  businessName: "",
  phone: "",
  email: "",
  region: "",
  city: "",
  subCity: "",
  password: "",
};

function AuthRegister() {
  const [activeTab, setActiveTab] = useState("buyer");
  const [userFormData, setUserFormData] = useState(initialUserState);
  const [sellerFormData, setSellerFormData] = useState(initialSellerState);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { toast } = useToast();

  function onSubmit(event) {
    event.preventDefault();
    
    // Build the payload based on the active tab
    const payload = activeTab === "buyer" 
      ? { ...userFormData, role: "user" }
      : { 
          ...sellerFormData, 
          role: "seller", 
          userName: sellerFormData.fullName // Map fullName to userName for the backend
        };

    dispatch(registerUser(payload)).then((data) => {
      if (data?.payload?.success) {
        toast({
          title: data?.payload?.message,
        });
        navigate("/auth/login");
      } else {
        toast({
          title: data?.payload?.message,
          variant: "destructive",
        });
      }
    });
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#171e2b]">
          Create an account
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

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-6">
          <TabsTrigger value="buyer">I am a Buyer</TabsTrigger>
          <TabsTrigger value="seller">I am a Tailor / Seller</TabsTrigger>
        </TabsList>
        
        <TabsContent value="buyer" className="mt-0">
          <CommonForm
            formControls={registerFormControls}
            buttonText={"Register as Buyer"}
            formData={userFormData}
            setFormData={setUserFormData}
            onSubmit={onSubmit}
          />
        </TabsContent>
        
        <TabsContent value="seller" className="mt-0">
          <CommonForm
            formControls={sellerFormElements}
            buttonText={"Register Shop"}
            formData={sellerFormData}
            setFormData={setSellerFormData}
            onSubmit={onSubmit}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default AuthRegister;
