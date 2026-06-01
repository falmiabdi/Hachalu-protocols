import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { capturePayment } from "@/store/shop/order-slice";
import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { useLocation } from "react-router-dom";

function PaypalReturnPage() {
  const dispatch = useDispatch();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const paymentId = params.get("paymentId");
  const payerId = params.get("PayerID");

  useEffect(() => {
    if (paymentId && payerId) {
      const orderId = JSON.parse(sessionStorage.getItem("currentOrderId"));

      console.log('[paypal-return] params', { paymentId, payerId, orderId });

      dispatch(capturePayment({ paymentId, payerId, orderId })).then((data) => {
        console.log('[paypal-return] capturePayment result', data);
        if (data?.payload?.success) {
          sessionStorage.removeItem("currentOrderId");
          window.location.href = "/shop/payment-success";
        } else {
          // show error for debugging
          console.error('[paypal-return] capture failed', data);
          alert('Payment capture failed: ' + (data?.payload?.message || 'Unknown error'));
        }
      }).catch((err) => {
        console.error('[paypal-return] capturePayment threw', err);
        alert('Payment capture threw an error. Check console.');
      });
    }
  }, [paymentId, payerId, dispatch]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Processing Payment...Please wait!</CardTitle>
      </CardHeader>
    </Card>
  );
}

export default PaypalReturnPage;
