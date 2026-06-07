import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchAvailableOrders,
  selfAssignOrder,
  fetchMyDeliveryProfile,
} from "@/store/delivery/tracking-slice";
import { Package, Truck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import ProfileHeader from "@/components/common/profile-header";

function DeliveryDashboard() {
  const dispatch = useDispatch();
  const { availableOrders, isLoading, deliveryProfile } = useSelector(
    (state) => state.deliveryTracking
  );

  useEffect(() => {
    dispatch(fetchAvailableOrders());
    dispatch(fetchMyDeliveryProfile());
  }, [dispatch]);

  const handleAcceptOrder = (orderId, subOrderId) => {
    dispatch(selfAssignOrder({ orderId, subOrderId })).then(() => {
      dispatch(fetchAvailableOrders());
    });
  };

  const ordersList = Array.isArray(availableOrders) ? availableOrders : [];
  const info = deliveryProfile?.deliveryInfo || {};

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Agent identity — avatar + cover banner */}
      <ProfileHeader
        name={deliveryProfile?.userName || "Delivery Agent"}
        subtitle={info.vehicleType ? `${info.vehicleType[0].toUpperCase()}${info.vehicleType.slice(1)} courier` : "Delivery Agent"}
        avatar={deliveryProfile?.profilePhoto || ""}
        banner={deliveryProfile?.profileBanner || ""}
        verified={(info.verificationBadges || []).some((b) => b.status === "approved")}
      />

      <div className="pb-4 border-b border-gray-100">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#0f172a]">
          Available Shipments
        </h1>
        <p className="mt-1 text-xs font-semibold text-gray-400">
          Browse, accept and pick up shipped packages across the marketplace.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-24 bg-gray-200" />
          <Skeleton className="h-24 bg-gray-200" />
        </div>
      ) : ordersList.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed bg-white p-16 shadow-sm">
          <div className="mb-4 rounded-full bg-blue-50 p-4 text-blue-600">
            <Package className="h-12 w-12" />
          </div>
          <h2 className="text-lg font-bold text-[#0f172a]">No available shipments right now</h2>
          <p className="mt-1 max-w-sm text-center text-sm font-medium text-gray-400">
            New shipped packages from across the marketplace will appear here for you to accept.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {ordersList.map((order) => (
            <Card
              key={order._id}
              className="overflow-hidden rounded-lg border border-gray-100 bg-white shadow-sm transition-all hover:shadow-md"
            >
              <CardContent className="flex flex-col gap-6 p-6 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-4">
                  <div className="rounded-lg bg-[#0f172a]/5 p-3 text-[#0f172a]">
                    <Package className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-[#0f172a]">
                      Deliver to: {order.shippingAddress}
                    </h3>
                    <p className="mt-1 text-xs font-semibold text-gray-500">
                      Parent ID: #{order.parentOrder} · Sub ID: #{order.subOrderId}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-5">
                  <div className="text-right">
                    <span className="block text-[10px] font-black uppercase tracking-wider text-gray-400">
                      Payout Fee
                    </span>
                    <span className="text-lg font-black text-emerald-600">
                      ${Number(order.deliveryFee || 0).toFixed(2)}
                    </span>
                  </div>
                  <button
                    onClick={() => handleAcceptOrder(order.parentOrder, order.subOrderId)}
                    className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-black text-white shadow-sm transition-all duration-200 hover:bg-blue-700"
                  >
                    <Truck className="h-4 w-4" />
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
