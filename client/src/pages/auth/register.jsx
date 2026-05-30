import CommonForm from "@/components/common/form";
import { useToast } from "@/components/ui/use-toast";
import { registerFormControls } from "@/config";
import { registerUser } from "@/store/auth-slice";
import { useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";

const initialUserState = {
  userName: "",
  email: "",
  password: "",
};

function AuthRegister() {
  const [userFormData, setUserFormData] = useState(initialUserState);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { toast } = useToast();

  function onSubmit(event) {
    event.preventDefault();
    
    const payload = { ...userFormData, role: "user" };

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
          Create your account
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

      <div className="mt-0">
        <CommonForm
          formControls={registerFormControls}
          buttonText={"Register"}
          formData={userFormData}
          setFormData={setUserFormData}
          onSubmit={onSubmit}
        />
      </div>
    </div>
  );
}

export default AuthRegister;
