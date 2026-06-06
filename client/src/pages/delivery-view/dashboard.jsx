import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchAvailableOrders,
  selfAssignOrder,
  fetchMyDeliveryProfile,
} from "@/store/delivery/tracking-slice";
import { Package, Truck } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { deliveryTheme as T } from "@/lib/delivery-theme";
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

  const ordersList = availableOrders.length > 0 ? availableOrders : [
    { _id: "1", subOrderId: "sub1", parentOrder: "order101", shippingAddress: "123 Mercato St, Addis Ababa", deliveryFee: 8.50 },
    { _id: "2", subOrderId: "sub2", parentOrder: "order102", shippingAddress: "45 Bole Road, Addis Ababa", deliveryFee: 12.00 },
  ];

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

      <div className="pb-4 border-b" style={{ borderColor: T.borderDark }}>
        <h1 className="text-3xl font-extrabold tracking-tight" style={{ color: T.textPrimary }}>
          Available Shipments
        </h1>
        <p className="font-semibold text-xs mt-1" style={{ color: T.textSecondary }}>
          Browse, accept and pick up shipped packages across the marketplace.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-24" style={{ backgroundColor: T.surfaceDark }} />
          <Skeleton className="h-24" style={{ backgroundColor: T.surfaceDark }} />
        </div>
      ) : (
        <div className="space-y-4">
          {ordersList.map((order) => (
            <div
              key={order._id}
              className="group overflow-hidden rounded-xl border shadow-sm transition-all duration-300 hover:-translate-y-0.5"
              style={{ backgroundColor: T.cardDark, borderColor: T.borderDark }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = T.surfaceDark;
                e.currentTarget.style.borderColor = T.gold;
                e.currentTarget.style.boxShadow = `0 8px 30px ${T.goldGlow}`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = T.cardDark;
                e.currentTarget.style.borderColor = T.borderDark;
                e.currentTarget.style.boxShadow = "";
              }}
            >
              <div className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl" style={{ backgroundColor: T.goldSoft, color: T.gold }}>
                    <Package className="w-6 h-6 animate-pulse" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm" style={{ color: T.textPrimary }}>
                      Deliver to: {order.shippingAddress}
                    </h3>
                    <p className="text-xxs font-semibold mt-1" style={{ color: T.textSecondary }}>
                      Parent ID: #{order.parentOrder} • Sub ID: #{order.subOrderId}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-5">
                  <div className="text-right">
                    <span
                      className="text-xxs font-extrabold uppercase tracking-wider block"
                      style={{ color: T.textSecondary }}
                    >
                      Payout Fee
                    </span>
                    <span className="text-lg font-black" style={{ color: T.goldBright }}>
                      ${order.deliveryFee.toFixed(2)}
                    </span>
                  </div>
                  <button
                    onClick={() => handleAcceptOrder(order.parentOrder, order.subOrderId)}
                    className="font-black text-xs px-4 py-2.5 rounded-lg flex items-center gap-2 transition-all duration-200 hover:brightness-110"
                    style={{
                      backgroundColor: T.gold,
                      color: "#121417",
                      boxShadow: `0 4px 16px ${T.goldGlow}`,
                    }}
                  >
                    <Truck className="w-4 h-4" />
                    <span>Accept Job</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default DeliveryDashboard;
