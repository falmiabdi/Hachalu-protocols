import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Button } from "../ui/button";
import { useNavigate } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { useId } from "react";

function AuthPromptDialog({ open, setOpen, message = "Please log in or register to unlock full marketplace features, manage your cart, and place orders." }) {
  const navigate = useNavigate();
  const descriptionId = useId();

  const handleLogin = () => {
    setOpen(false);
    navigate("/auth/login");
  };

  const handleRegister = () => {
    setOpen(false);
    navigate("/auth/register");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-[420px] p-6 rounded-xl border border-gray-100 shadow-2xl bg-white/95 backdrop-blur-md" descriptionId={descriptionId}>
        <DialogHeader className="flex flex-col items-center justify-center text-center space-y-4">
          <div className="p-3 bg-primary/10 rounded-full text-primary animate-pulse">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <DialogTitle className="text-2xl font-bold tracking-tight text-gray-900">
            Account Required
          </DialogTitle>
          <DialogDescription id={descriptionId} className="text-sm text-gray-500 max-w-xs leading-relaxed">
            {message}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3 mt-6">
          <Button
            onClick={handleLogin}
            className="w-full bg-gradient-to-r from-primary to-primary/90 hover:from-primary/95 hover:to-primary text-white py-6 rounded-lg font-semibold shadow-md transition-all duration-200"
          >
            Log In
          </Button>
          <Button
            onClick={handleRegister}
            variant="outline"
            className="w-full border-gray-200 hover:bg-gray-50 py-6 rounded-lg font-semibold text-gray-700 transition-all duration-200"
          >
            Create an Account
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default AuthPromptDialog;