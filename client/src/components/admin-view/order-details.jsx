import { useState } from "react";
import CommonForm from "../common/form";
import {
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../ui/dialog";
import { Label } from "../ui/label";
import { Separator } from "../ui/separator";
import { Badge } from "../ui/badge";
import { useDispatch, useSelector } from "react-redux";
import {
  getAllOrdersForAdmin,
  getOrderDetailsForAdmin,
  updateOrderStatus,
} from "@/store/admin/order-slice";
import { useToast } from "../ui/use-toast";

const initialFormData = {
  status: "",
};

function AdminOrderDetailsView({ orderDetails }) {
  const [formData, setFormData] = useState(initialFormData);
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const { toast } = useToast();

  console.log(orderDetails, "orderDetailsorderDetails");

  function handleUpdateStatus(event) {
    event.preventDefault();
    const { status } = formData;

    dispatch(
      updateOrderStatus({ id: orderDetails?._id, orderStatus: status })
    ).then((data) => {
      if (data?.payload?.success) {
        dispatch(getOrderDetailsForAdmin(orderDetails?._id));
        dispatch(getAllOrdersForAdmin());
        setFormData(initialFormData);
        toast({
          title: data?.payload?.message,
        });
      }
    });
  }

   return (
     <DialogContent className="sm:max-w-[600px] p-6">
       <DialogHeader className="sr-only">
         <DialogTitle>Admin Order Details</DialogTitle>
         <DialogDescription>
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
                     className="flex items-center justify-between text-sm py-2 px-2 bg-slate-50/50 rounded"
                   >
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

export default AdminOrderDetailsView;
