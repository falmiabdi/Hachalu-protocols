import Address from "@/components/shopping-view/address";
import img from "@/assets/suit (2).png";
import { useDispatch, useSelector } from "react-redux";
import UserCartItemsContent from "@/components/shopping-view/cart-items-content";
import { Button } from "@/components/ui/button";
import { useState } from "react";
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

  console.log(currentSelectedAddress, "cartItems");

  const totalCartAmount =
    cartItems && cartItems.items && cartItems.items.length > 0
      ? cartItems.items.reduce(
          (sum, currentItem) =>
            sum +
            (currentItem?.salePrice > 0
              ? currentItem?.salePrice
              : currentItem?.price) *
              currentItem?.quantity,
          0
        )
      : 0;

  function handleInitiatePaypalPayment() {
    if (cartItems.length === 0) {
      toast({
        title: "Your cart is empty. Please add items to proceed",
        variant: "destructive",
      });

      return;
    }
    if (currentSelectedAddress === null) {
      toast({
        title: "Please select one address to proceed.",
        variant: "destructive",
      });

      return;
    }

    const orderData = {
      userId: user?.id,
      cartId: cartItems?._id,
      cartItems: cartItems.items.map((singleCartItem) => ({
        productId: singleCartItem?.productId,
        title: singleCartItem?.title,
        image: singleCartItem?.image,
        price:
          singleCartItem?.salePrice > 0
            ? singleCartItem?.salePrice
            : singleCartItem?.price,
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
      orderStatus: paymentMethod === "cod" ? "confirmed" : "pending",
      paymentMethod: paymentMethod,
      paymentStatus: paymentMethod === "cod" ? "pending" : "pending",
      totalAmount: totalCartAmount,
      orderDate: new Date(),
      orderUpdateDate: new Date(),
      paymentId: "",
      payerId: "",
    };

    dispatch(createNewOrder(orderData)).then((data) => {
      console.log(data, "order_response");
      if (data?.payload?.success) {
        if (paymentMethod === "cod") {
          toast({
            title: "Order placed successfully! Awaiting seller confirmation.",
          });
          // Redirect to orders page for COD
          setTimeout(() => {
            window.location.href = "/shop/orders";
          }, 1500);
        } else {
          setIsPaymemntStart(true);
        }
      } else {
        setIsPaymemntStart(false);
        toast({
          title: data?.payload?.message || "Failed to create order",
          variant: "destructive",
        });
      }
    });
  }

  if (approvalURL) {
    window.location.href = approvalURL;
  }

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
          {cartItems && cartItems.items && cartItems.items.length > 0
            ? cartItems.items.map((item) => (
                <UserCartItemsContent cartItem={item} />
              ))
            : null}
          <div className="mt-8 space-y-4">
            <div className="flex justify-between">
              <span className="font-bold">Total</span>
              <span className="font-bold">${totalCartAmount.toFixed(2)}</span>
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
