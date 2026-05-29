import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchMyActiveOrders, updateDeliveryTracking } from "@/store/delivery/tracking-slice";
import { Compass, CheckCircle2, Navigation, AlertCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function DeliveryMyActiveOrders() {
  const dispatch = useDispatch();
  const { activeOrders, isLoading } = useSelector((state) => state.deliveryTracking);

  useEffect(() => {
    dispatch(fetchMyActiveOrders());
  }, [dispatch]);

  const handleUpdateStatus = (orderId, subOrderId, status) => {
    dispatch(
      updateDeliveryTracking({
        orderId,
        subOrderId,
        status,
        currentLocation: "Transit Point, Addis Ababa",
        note: "Package is on the move.",
      })
    ).then(() => {
      dispatch(fetchMyActiveOrders());
    });
  };

  const myOrders = activeOrders.length > 0 ? activeOrders : [
    { _id: "1", subOrderId: "sub1", parentOrder: "order101", shippingAddress: "123 Mercato St, Addis Ababa", status: "in_transit" },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="pb-4 border-b border-gray-100">
        <h1 className="text-3xl font-extrabold text-[#171e2b] tracking-tight">Active Transits</h1>
        <p className="text-gray-400 font-semibold text-xs mt-1">Track, route, and update tracking events for packages in your delivery vehicle.</p>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 bg-gray-200" />
      ) : (
        <div className="space-y-4">
          {myOrders.map((order) => (
            <Card
              key={order._id}
              className="overflow-hidden border border-gray-100 bg-white rounded-xl shadow-sm hover:shadow-md transition-all duration-300"
            >
              <CardContent className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-amber-50 text-amber-600 rounded-xl animate-pulse-transit">
                    <Navigation className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm text-[#171e2b]">Destination: {order.shippingAddress}</h3>
                    <p className="text-xxs text-gray-400 font-semibold mt-1">
                      Parent ID: #{order.parentOrder} • Status: <span className="text-amber-600 font-bold uppercase">{order.status}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => handleUpdateStatus(order.parentOrder, order.subOrderId, "delivered")}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-4 py-2.5 rounded-lg flex items-center gap-2 shadow transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Confirm Delivery</span>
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

export default DeliveryMyActiveOrders;
