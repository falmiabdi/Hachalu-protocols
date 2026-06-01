import { useSelector } from "react-redux";
import { Badge } from "../ui/badge";
import {
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../ui/dialog";
import { Label } from "../ui/label";
import { Separator } from "../ui/separator";

function ShoppingOrderDetailsView({ orderDetails }) {
  const { user } = useSelector((state) => state.auth);

  return (
    <DialogContent className="sm:max-w-[600px]">
      <DialogHeader className="sr-only">
        <DialogTitle>Order Details</DialogTitle>
        <DialogDescription>
          View detailed information about this order.
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-6 p-6">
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
                  <li key={item.productId || item.title} className="flex items-center justify-between text-sm py-2 px-2 bg-slate-50/50 rounded">
                    <span className="font-medium">{item.title}</span>
                    <div className="flex gap-4 text-xs">
                      <span className="text-slate-600">Qty: {item.quantity}</span>
                      <span className="font-semibold text-slate-900">Price: ${(item.price / 100).toFixed(2)}</span>
                    </div>
                  </li>
                ))
              : null}
          </ul>
        </div>
        <Separator />
        <div className="grid gap-3">
          <div className="font-bold text-base">Shipping Info</div>
          <div className="grid gap-2 text-sm bg-slate-50 p-4 rounded-lg border border-slate-200">
            <div className="grid gap-0.5">
              <span className="font-semibold text-slate-900">{user.userName}</span>
              <span className="text-muted-foreground">{orderDetails?.addressInfo?.address}</span>
              <span className="text-muted-foreground">{orderDetails?.addressInfo?.city}</span>
              <span className="text-muted-foreground">{orderDetails?.addressInfo?.pincode}</span>
              <span className="text-muted-foreground">{orderDetails?.addressInfo?.phone}</span>
              {orderDetails?.addressInfo?.notes && <span className="text-muted-foreground italic">{orderDetails?.addressInfo?.notes}</span>}
            </div>
          </div>
        </div>
      </div>
    </DialogContent>
  );
}

export default ShoppingOrderDetailsView;
