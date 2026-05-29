import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchSellerOrders } from "@/store/seller/shop-slice";
import { ReceiptText, Calendar, DollarSign, Package } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function SellerOrders() {
  const dispatch = useDispatch();
  const { orders, isLoading } = useSelector((state) => state.sellerShop);

  useEffect(() => {
    dispatch(fetchSellerOrders());
  }, [dispatch]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="pb-4 border-b border-gray-100">
        <h1 className="text-3xl font-extrabold text-[#171e2b] tracking-tight">Customer Orders</h1>
        <p className="text-gray-400 font-semibold text-xs mt-1">Manage processing sub-orders, logistics and buyer status.</p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-20 bg-gray-200" />
          <Skeleton className="h-20 bg-gray-200" />
        </div>
      ) : orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-16 bg-white border border-dashed rounded-xl shadow-sm">
          <div className="p-4 bg-[#ddb3a3]/10 rounded-full text-[#ddb3a3] mb-4">
            <ReceiptText className="w-12 h-12" />
          </div>
          <h2 className="text-[#171e2b] font-bold text-lg">No Orders Placed</h2>
          <p className="text-gray-400 font-medium text-sm mt-1 max-w-sm text-center">
            As soon as customers buy products from your store, they will appear here!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Card
              key={order._id}
              className="overflow-hidden border border-gray-100 bg-white rounded-xl shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer"
            >
              <CardContent className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-[#171e2b]/5 rounded-xl text-[#171e2b]">
                    <Package className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-[#171e2b]">Order #{order._id.substring(0, 8).toUpperCase()}</span>
                      <span className="text-xxs font-black bg-slate-100 text-gray-500 px-2 py-0.5 rounded uppercase">
                        {order.orderStatus}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xxs font-semibold text-gray-400">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(order.orderDate).toLocaleDateString()}
                      </span>
                      <span className="flex items-center gap-1">
                        <DollarSign className="w-3.5 h-3.5" />
                        Total Payment: ${order.totalAmount.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button className="bg-transparent hover:bg-[#171e2b]/5 border border-[#171e2b]/20 text-[#171e2b] font-extrabold text-xs px-4 py-2 rounded-lg transition-colors">
                    View Details
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default SellerOrders;
