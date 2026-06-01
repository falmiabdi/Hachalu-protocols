import Address from "@/components/shopping-view/address";
import img from "@/assets/suit (2).png";
import { useDispatch, useSelector } from "react-redux";
import UserCartItemsContent from "@/components/shopping-view/cart-items-content";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { createNewOrder } from "@/store/shop/order-slice";
import { Navigate } from "react-router-dom";    
import { useToast } from "@/components/ui/use-toast";

function ShoppingCheckout() {
  const { cartItems } = useSelector((state) => state.shopCart);
  const { user } = useSelector((state) => state.auth);
  const { approvalURL } = useSelector((state) => state.shopOrder);
  const [currentSelectedAddress, setCurrentSelectedAddress] = useState(null);
  const [isPaymentStart, setIsPaymemntStart] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("paypal"); // paypal | chapa | telebirr | cod
  const dispatch = useDispatch();
  const { toast } = useToast();

  const cartItemList = cartItems?.items || [];
  const itemTotal = cartItemList.reduce(
    (sum, currentItem) =>
      sum +
      ((currentItem?.salePrice > 0 ? currentItem?.salePrice : currentItem?.price) || 0) *
        (currentItem?.quantity || 0),
    0
  );
  const vendorCount = Array.from(new Set(cartItemList.map((item) => item.sellerId))).length;
  const deliveryTotal = vendorCount * 5;
  const totalCartAmount = itemTotal + deliveryTotal;

  function handleInitiatePaypalPayment() {
    if (cartItemList.length === 0) {
      toast({
        title: "Your cart is empty. Please add items to proceed",
        variant: "destructive",
      });
      return;
    }

    if (!currentSelectedAddress) {
      toast({
        title: "Please select one address to proceed.",
        variant: "destructive",
      });
      return;
    }

    setIsPaymemntStart(true);

    // Only send minimal cart info: productId and quantity.
    const orderData = {
      userId: user?.id,
      cartId: cartItems?._id,
      cartItems: cartItemList.map((singleCartItem) => ({
        productId: singleCartItem?.productId,
        quantity: singleCartItem?.quantity,
      })),
      addressInfo: {
        addressId: currentSelectedAddress?._id,
        address: currentSelectedAddress?.address,
        city: currentSelectedAddress?.city,
        pincode: currentSelectedAddress?.pincode,
        phone: currentSelectedAddress?.phone,
        notes: currentSelectedAddress?.notes,
      },
      paymentMethod,
    };

    console.log("[checkout] create order request", {
      paymentMethod,
      cartId: cartItems?._id,
      cartItemCount: orderData.cartItems.length,
      totalCartAmount,
      addressId: currentSelectedAddress?._id,
    });

    dispatch(createNewOrder(orderData)).then((data) => {
      console.log("[checkout] createNewOrder response", data);
      if (data?.payload?.success) {
        if (paymentMethod === "cod") {
          toast({
            title: "Order placed successfully! Awaiting seller confirmation.",
          });
          setIsPaymemntStart(false);
          setTimeout(() => {
            window.location.href = "/shop/orders";
          }, 1500);
        }
      } else {
        setIsPaymemntStart(false);
        toast({
          title: data?.payload?.message || "Failed to create order",
          variant: "destructive",
        });
      }
    }).catch(() => {
      setIsPaymemntStart(false);
    });
  }

  useEffect(() => {
    if (approvalURL) {
      window.location.href = approvalURL;
    }
  }, [approvalURL]);

  return (
    <div className="flex flex-col">
      <div className="relative h-[300px] w-full overflow-hidden">
        <img src={img} className="h-full w-full object-cover object-center" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-5 p-5">
        <Address
          selectedId={currentSelectedAddress}
          setCurrentSelectedAddress={setCurrentSelectedAddress}
        />
        <div className="flex flex-col gap-4">
          {cartItemList.length > 0
            ? cartItemList.map((item) => (
                <UserCartItemsContent key={item.productId} cartItem={item} />
              ))
            : null}
          <div className="mt-8 space-y-4">
            <div className="flex justify-between text-sm text-slate-500">
              <span>Items total</span>
              <span>${itemTotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm text-slate-500">
              <span>Delivery fee</span>
              <span>${deliveryTotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between border-t pt-3 font-bold text-base">
              <span>Total</span>
              <span>${totalCartAmount.toFixed(2)}</span>
            </div>

            {/* Payment Method Selection */}
            <div className="border-t pt-4">
              <label className="block text-sm font-semibold mb-3">Payment Method:</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setPaymentMethod("paypal")}
                  className={`py-2 px-3 rounded border text-sm ${
                    paymentMethod === "paypal"
                      ? "border-orange-600 bg-orange-50"
                      : "border-gray-300"
                  }`}
                >
                  PayPal
                </button>
                <button
                  onClick={() => setPaymentMethod("chapa")}
                  className={`py-2 px-3 rounded border text-sm ${
                    paymentMethod === "chapa"
                      ? "border-orange-600 bg-orange-50"
                      : "border-gray-300"
                  }`}
                >
                  Chapa (ETB)
                </button>
                <button
                  onClick={() => setPaymentMethod("telebirr")}
                  className={`py-2 px-3 rounded border text-sm ${
                    paymentMethod === "telebirr"
                      ? "border-orange-600 bg-orange-50"
                      : "border-gray-300"
                  }`}
                >
                  Telebirr (ETB)
                </button>
                <button
                  onClick={() => setPaymentMethod("cod")}
                  className={`py-2 px-3 rounded border text-sm ${
                    paymentMethod === "cod"
                      ? "border-orange-600 bg-orange-50"
                      : "border-gray-300"
                  }`}
                >
                  Cash on Delivery
                </button>
              </div>
            </div>
          </div>
          <div className="mt-4 w-full">
            <Button
              onClick={handleInitiatePaypalPayment}
              className="w-full"
              disabled={isPaymentStart}
            >
              {isPaymentStart
                ? "Processing Payment..."
                : `Checkout with ${paymentMethod === "paypal" ? "PayPal" : paymentMethod === "chapa" ? "Chapa" : paymentMethod === "telebirr" ? "Telebirr" : "Cash on Delivery"}`}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ShoppingCheckout;
