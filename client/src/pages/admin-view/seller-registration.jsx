import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, CheckCircle2, ArrowLeft, Mail } from "lucide-react";

function SellerRegistration() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: "",
    name: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [registeredSeller, setRegisteredSeller] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    // Validation
    if (!formData.email || !formData.name) {
      setError("Email and business name are required.");
      return;
    }

    if (!formData.email.includes("@")) {
      setError("Please provide a valid email address.");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/admin/sellers/register`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(formData),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        const message =
          data.message ||
          (response.status === 409
            ? "This email is already registered. Use a different email."
            : "Failed to register seller.");
        setError(message);
        return;
      }

      setSuccess(data.message);
      setRegisteredSeller(data.data);
      setFormData({
        email: "",
        name: "",
      });

      // Auto-close success message after 5 seconds and redirect
      setTimeout(() => {
        navigate("/admin/sellers");
      }, 3000);
    } catch (err) {
      console.error("[SellerRegistration]", err);
      setError("An error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-[#0f172a]">Register New Seller</h1>
          <p className="text-gray-600 mt-1">Create a seller account and send login credentials</p>
        </div>
        <Button
          variant="outline"
          onClick={() => navigate("/admin/sellers")}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Sellers
        </Button>
      </div>

      {/* Success Message */}
      {success && registeredSeller && (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5" />
              <div>
                <h3 className="font-semibold text-green-800">{success}</h3>
                <p className="text-green-700 text-sm mt-1">
                  Email sent to <strong>{registeredSeller.email}</strong> with login credentials.
                </p>
                <div className="mt-3 p-3 bg-white rounded border border-green-200 text-xs">
                  <p className="font-semibold text-green-800">Account Details:</p>
                  <p className="text-green-700">Email: {registeredSeller.email}</p>
                  <p className="text-green-700">Shop ID: {registeredSeller.shopId}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Registration Form */}
      <Card className="max-w-2xl">
        <CardHeader className="bg-gradient-to-r from-[#0f172a] to-[#2d3e5f] text-white rounded-t-lg">
          <CardTitle>Seller Registration Form</CardTitle>
          <CardDescription className="text-gray-200">
            Enter seller details. A login email will be sent automatically.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email Address * <span className="text-red-500">required</span>
              </label>
              <Input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="seller@example.com"
                disabled={isLoading}
                required
              />
              <p className="text-xs text-gray-500 mt-1">Seller will receive login credentials here</p>
            </div>

            {/* Business Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Business Name * <span className="text-red-500">required</span>
              </label>
              <Input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g., Tailor Shop"
                disabled={isLoading}
                required
              />
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex items-start gap-2">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <p>{error}</p>
              </div>
            )}

            {/* Info Box */}
            <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded-lg text-sm space-y-2">
              <div className="flex items-start gap-2">
                <Mail className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-semibold">What happens next:</p>
                  <ol className="list-decimal list-inside mt-1 space-y-1">
                    <li>An initial password will be generated</li>
                    <li>Login credentials will be sent to the email</li>
                    <li>Seller must change password on first login</li>
                    <li>Seller completes shop profile</li>
                    <li>You review and approve/reject the shop</li>
                  </ol>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex gap-3">
              <Button
                type="submit"
                disabled={isLoading}
                className="flex-1 bg-[#0f172a] hover:bg-[#2d3e5f] font-bold"
              >
                {isLoading ? "Registering Seller..." : "Register Seller"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate("/admin/sellers")}
                disabled={isLoading}
              >
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default SellerRegistration;