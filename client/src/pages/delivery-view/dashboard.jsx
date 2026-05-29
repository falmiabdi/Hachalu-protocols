import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAvailableOrders, selfAssignOrder } from "@/store/delivery/tracking-slice";
import { Package, Truck, Compass, CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function DeliveryDashboard() {
  const dispatch = useDispatch();
  const { availableOrders, isLoading } = useSelector((state) => state.deliveryTracking);

  useEffect(() => {
    dispatch(fetchAvailableOrders());
  }, [dispatch]);

  const handleAcceptOrder = (orderId, subOrderId) => {
    dispatch(selfAssignOrder({ orderId, subOrderId })).then(() => {
      dispatch(fetchAvailableOrders());
    });
  };

  const ordersList = availableOrders.length > 0 ? availableOrders : [
    { _id: "1", subOrderId: "sub1", parentOrder: "order101", shippingAddress: "123 Mercato St, Addis Ababa", deliveryFee: 8.50 },
    { _id: "2", subOrderId: "sub2", parentOrder: "order102", shippingAddress: "45 Bole Road, Addis Ababa", deliveryFee: 12.00 },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="pb-4 border-b border-gray-100">
        <h1 className="text-3xl font-extrabold text-[#171e2b] tracking-tight">Available Shipments</h1>
        <p className="text-gray-400 font-semibold text-xs mt-1">Browse, accept and pick up shipped packages across the marketplace.</p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-24 bg-gray-200" />
          <Skeleton className="h-24 bg-gray-200" />
        </div>
      ) : (
        <div className="space-y-4">
          {ordersList.map((order) => (
            <Card
              key={order._id}
              className="overflow-hidden border border-gray-100 bg-white rounded-xl shadow-sm hover:shadow-md transition-all duration-300"
            >
              <CardContent className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-[#ddb3a3]/10 text-[#171e2b] rounded-xl">
                    <Package className="w-6 h-6 animate-pulse" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm text-[#171e2b]">Deliver to: {order.shippingAddress}</h3>
                    <p className="text-xxs text-gray-400 font-semibold mt-1">
                      Parent ID: #{order.parentOrder} • Sub ID: #{order.subOrderId}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-5">
                  <div className="text-right">
                    <span className="text-xxs font-extrabold text-gray-400 uppercase tracking-wider block">Payaout Fee</span>
                    <span className="text-lg font-black text-[#171e2b]">${order.deliveryFee.toFixed(2)}</span>
                  </div>
                  <button
                    onClick={() => handleAcceptOrder(order.parentOrder, order.subOrderId)}
                    className="bg-[#171e2b] text-[#ddb3a3] hover:bg-[#171e2b]/90 font-black text-xs px-4 py-2.5 rounded-lg flex items-center gap-2 shadow accent-button"
                  >
                    <Truck className="w-4 h-4" />
                    <span>Accept Job</span>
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

export default DeliveryDashboard;
