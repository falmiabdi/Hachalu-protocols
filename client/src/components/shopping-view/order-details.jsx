import { Truck, UserPlus, Check, Ban, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import axios from "axios";
import { useId } from "react";

function ShoppingOrderDetails({ orderId, setOpen }) {
  const [orderDetails, setOrderDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const descriptionId = useId();

  useEffect(() => {
    const fetchOrderDetails = async () => {
      setLoading(true);
      try {
        const res = await axios.get(
          `${import.meta.env.VITE_API_URL}/api/orders/${orderId}`,
          {
            withCredentials: true,
          }
        );

        if (res.data?.success) {
          setOrderDetails(res.data.order);
        } else {
          toast({
            title: "Failed to fetch order details",
            variant: "destructive",
          });
        }
      } catch (e) {
        console.error(e);
        toast({
          title: "An error occurred",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    if (orderId) {
      fetchOrderDetails();
    }
  }, [orderId]);

  if (loading) {
    return (
      <DialogContent className="sm:max-w-[600px] p-6" descriptionId={descriptionId}>
        <DialogHeader className="sr-only">
          <DialogTitle>Order Details</DialogTitle>
          <DialogDescription id={descriptionId}>
            Loading order details...
          </DialogDescription>
        </DialogHeader>
        <div className="text-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
          <p className="mt-4">Loading order details...</p>
        </div>
      </DialogContent>
    );
  }

  if (!orderDetails) {
    return (
      <DialogContent className="sm:max-w-[600px] p-6" descriptionId={descriptionId}>
        <DialogHeader className="sr-only">
          <DialogTitle>Order Details</DialogTitle>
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
        <DialogTitle>Order Details</DialogTitle>
        <DialogDescription id={descriptionId}>
          View your order details and status.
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
              {orderDetails?.orderStatus === "processing" && (
                <span className="text-green-600">Processing</span>
              )}
              {orderDetails?.orderStatus === "shipped" && (
                <span className="text-blue-600">Shipped</span>
              )}
              {orderDetails?.orderStatus === "delivered" && (
                <span className="text-green-500">Delivered</span>
              )}
              {orderDetails?.orderStatus === "completed" && (
                <span className="text-green-600">Completed</span>
              )}
              {orderDetails?.orderStatus === "cancelled" && (
                <span className="text-red-600">Cancelled</span>
              )}
            </Label>
          </div>
        </div>
        <Separator />
        <div className="grid gap-3">
          <div className="font-bold text-base">Order Details</div>
          <ul className="grid gap-2 space-y-2">
            {orderDetails?.items && orderDetails?.items.length > 0
              ? orderDetails?.items.map((item) => (
                  <li
                    key={item.productId || item.title}
                    className="flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-10 h-10 rounded object-cover"
                      />
                      <div>
                        <p className="font-medium">{item.title}</p>
                        <p className="text-xs text-gray-500">
                          {item.color || "N/A"} • {item.size || "N/A"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <p className="text-gray-600">${(item.price / 100).toFixed(2)}</p>
                      <p className="font-medium">x{item.quantity}</p>
                    </div>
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

export default ShoppingOrderDetails;