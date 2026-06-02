import { Store, UserPlus, Check, Ban } from "lucide-react";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Label } from "@/components/ui/label";
import { Loader } from "@/components/ui/loader";
import axios from "axios";
import { useId } from "react";

function AdminOrderDetails({ orderId, setOpen }) {
  const [orderDetails, setOrderDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const descriptionId = useId();

  useEffect(() => {
    const fetchOrderDetails = async () => {
      setLoading(true);
      try {
        const res = await axios.get(
          `${import.meta.env.VITE_API_URL}/api/admin/orders/${orderId}`,
          {
            withCredentials: true,
          }
        );

        if (res.data?.success) {
          setOrderDetails(res.data.order);
        } else {
          console.error("Failed to fetch order details");
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };

    if (orderId) {
      fetchOrderDetails();
    }
  }, [orderId]);

  const handleUpdateOrderStatus = async (status) => {
    try {
      const res = await axios.put(
        `${import.meta.env.VITE_API_URL}/api/admin/orders/${orderId}/status`,
        { status },
        { withCredentials: true }
      );
      if (res.data?.success) {
        setOpen(false);
      }
    } catch (e) {
      console.error("Failed to update order status", e);
    }
  };

  if (loading) {
    return (
      <DialogContent className="sm:max-w-[600px] p-6" descriptionId={descriptionId}>
        <DialogHeader className="sr-only">
          <DialogTitle>Admin Order Details</DialogTitle>
          <DialogDescription id={descriptionId}>
            Loading order details...
          </DialogDescription>
        </DialogHeader>
        <div className="text-center py-8">
          <Loader className="h-8 w-8" />
          <p className="mt-4">Loading order details...</p>
        </div>
      </DialogContent>
    );
  }

  if (!orderDetails) {
    return (
      <DialogContent className="sm:max-w-[600px] p-6" descriptionId={descriptionId}>
        <DialogHeader className="sr-only">
          <DialogTitle>Admin Order Details</DialogTitle>
          <DialogDescription id={descriptionId}>
            Order not found.
          </DialogDescription>
        </DialogHeader>
        <div className="text-center py-8">
          <p>Order not found</p>
        </div>
      </DialogContent>
    );
  }

  return (
    <DialogContent className="sm:max-w-[600px] p-6" descriptionId={descriptionId}>
      <DialogHeader className="sr-only">
        <DialogTitle>Admin Order Details</DialogTitle>
        <DialogDescription id={descriptionId}>
          Manage and review details for this order.
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-6">
        <div className="grid gap-3 space-y-2">
          <div className="flex items-center justify-between py-1.5">
            <p className="font-medium">Order ID</p>
            <Label>{orderDetails?._id}</Label>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <p className="font-medium">Order Date</p>
            <Label>{orderDetails?.orderDate.split("T")[0]}</Label>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <p className="font-medium">Order Price</p>
            <Label>${(orderDetails?.totalAmount / 100).toFixed(2)}</Label>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <p className="font-medium">Payment method</p>
            <Label>{orderDetails?.paymentMethod}</Label>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <p className="font-medium">Payment Status</p>
            <Label>{orderDetails?.paymentStatus}</Label>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <p className="font-medium">Order Status</p>
            <Label>
              <Badge
                className={`py-1 px-3 text-white font-semibold ${
                  orderDetails?.orderStatus === "processing"
                    ? "bg-green-500"
                    : orderDetails?.orderStatus === "rejected"
                      ? "bg-red-600"
                      : "bg-slate-800"
                }`}
              >
                {orderDetails?.orderStatus}
              </Badge>
            </Label>
          </div>
        </div>
        <Separator />
        <div className="grid gap-3">
          <div className="font-bold text-base">Order Details</div>
          <ul className="grid gap-2 space-y-2">
            {orderDetails?.cartItems && orderDetails?.cartItems.length > 0
              ? orderDetails?.cartItems.map((item) => (
                  <li
                    key={item.productId || item.title || `${item.quantity}-${item.price}`}
                    className="flex items-center justify-between"
                  >
                    <span className="text-gray-600">{item.title}</span>
                    <span className="font-medium">x{item.quantity}</span>
                  </li>
                ))
              : (
                <p className="text-gray-500">
                  No items in this order
                </p>
              )}
          </ul>
        </div>
      </div>
    </DialogContent>
  );
}

export default AdminOrderDetails;