import { DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Loader2 } from "lucide-react";
import { useId } from "react";

function formatAmount(value) {
  const amount = Number(value || 0);

  return amount > 1000 ? `$${amount.toFixed(2)}` : `$${amount.toFixed(2)}`;
}

function ShoppingOrderDetails({ orderDetails, loading = false }) {
  const descriptionId = useId();

  if (loading) {
    return (
      <DialogContent className="sm:max-w-[600px] p-6" descriptionId={descriptionId}>
        <DialogHeader className="sr-only">
          <DialogTitle>Order Details</DialogTitle>
          <DialogDescription id={descriptionId}>
            Loading order details.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center justify-center py-8 text-center">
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
            Order details were not found.
          </DialogDescription>
        </DialogHeader>
        <div className="py-8 text-center">
          <p>Order not found</p>
        </div>
      </DialogContent>
    );
  }

  const items = orderDetails?.cartItems || orderDetails?.items || [];

  return (
    <DialogContent className="sm:max-w-[600px] p-6" descriptionId={descriptionId}>
      <DialogHeader>
        <DialogTitle>Order Details</DialogTitle>
        <DialogDescription id={descriptionId}>
          Review your order items, payment, and current status.
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-6">
        <div className="grid gap-3">
          <div className="flex items-center justify-between gap-4 py-1.5">
            <p className="font-medium">Order ID</p>
            <Label className="break-all text-right">{orderDetails?._id}</Label>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <p className="font-medium">Order Date</p>
            <Label>{orderDetails?.orderDate?.split("T")[0] || "N/A"}</Label>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <p className="font-medium">Order Price</p>
            <Label>{formatAmount(orderDetails?.totalAmount)}</Label>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <p className="font-medium">Payment Method</p>
            <Label>{orderDetails?.paymentMethod || "N/A"}</Label>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <p className="font-medium">Payment Status</p>
            <Label>{orderDetails?.paymentStatus || "N/A"}</Label>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <p className="font-medium">Order Status</p>
            <Label>{orderDetails?.orderStatus || "N/A"}</Label>
          </div>
        </div>
        <Separator />
        <div className="grid gap-3">
          <div className="font-bold text-base">Items</div>
          <ul className="grid gap-3">
            {items.length > 0 ? (
              items.map((item) => (
                <li
                  key={item.productId || item.title || `${item.quantity}-${item.price}`}
                  className="flex items-center justify-between gap-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.title}
                        className="h-10 w-10 rounded object-cover"
                      />
                    ) : null}
                    <div className="min-w-0">
                      <p className="truncate font-medium">{item.title}</p>
                      <p className="text-xs text-gray-500">
                        {item.color || "N/A"} / {item.size || "N/A"}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-gray-600">{formatAmount(item.price)}</p>
                    <p className="font-medium">x{item.quantity}</p>
                  </div>
                </li>
              ))
            ) : (
              <p className="text-gray-500">No items in this order</p>
            )}
          </ul>
        </div>
      </div>
    </DialogContent>
  );
}

export default ShoppingOrderDetails;
