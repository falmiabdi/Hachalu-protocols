import { StarIcon } from "lucide-react";
import { Avatar, AvatarFallback } from "../ui/avatar";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../ui/dialog";
import { Separator } from "../ui/separator";
import { Input } from "../ui/input";
import { useDispatch, useSelector } from "react-redux";
import { addToCart, fetchCartItems } from "@/store/shop/cart-slice";
import { useToast } from "../ui/use-toast";
import { setProductDetails } from "@/store/shop/products-slice";
import { Label } from "../ui/label";
import StarRatingComponent from "../common/star-rating";
import { useEffect, useState } from "react";
import { addReview, getReviews } from "@/store/shop/review-slice";

function ProductDetailsDialog({ open, setOpen, productDetails }) {
  const [reviewMsg, setReviewMsg] = useState("");
  const [rating, setRating] = useState(0);
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { cartItems } = useSelector((state) => state.shopCart);
  const { reviews } = useSelector((state) => state.shopReview);

  const { toast } = useToast();

  function handleRatingChange(getRating) {
    console.log(getRating, "getRating");

    setRating(getRating);
  }

  function handleAddToCart(getCurrentProductId, getTotalStock) {
    let getCartItems = cartItems.items || [];

    if (getCartItems.length) {
      const indexOfCurrentItem = getCartItems.findIndex(
        (item) => item.productId === getCurrentProductId
      );
      if (indexOfCurrentItem > -1) {
        const getQuantity = getCartItems[indexOfCurrentItem].quantity;
        if (getQuantity + 1 > getTotalStock) {
          toast({
            title: `Only ${getQuantity} quantity can be added for this item`,
            variant: "destructive",
          });

          return;
        }
      }
    }
    dispatch(
      addToCart({
        userId: user?.id,
        productId: getCurrentProductId,
        quantity: 1,
      })
    ).then((data) => {
      if (data?.payload?.success) {
        dispatch(fetchCartItems(user?.id));
        toast({
          title: "Product is added to cart",
        });
      }
    });
  }

  function handleDialogClose() {
    setOpen(false);
    dispatch(setProductDetails());
    setRating(0);
    setReviewMsg("");
  }

  function handleAddReview() {
    dispatch(
      addReview({
        productId: productDetails?._id,
        userId: user?.id,
        userName: user?.userName,
        reviewMessage: reviewMsg,
        reviewValue: rating,
      })
    ).then((data) => {
      if (data.payload.success) {
        setRating(0);
        setReviewMsg("");
        dispatch(getReviews(productDetails?._id));
        toast({
          title: "Review added successfully!",
        });
      }
    });
  }

  useEffect(() => {
    if (productDetails !== null) dispatch(getReviews(productDetails?._id));
  }, [productDetails]);

  console.log(reviews, "reviews");

  const averageReview =
    reviews && reviews.length > 0
      ? reviews.reduce((sum, reviewItem) => sum + reviewItem.reviewValue, 0) /
        reviews.length
      : 0;

  return (
    <Dialog open={open} onOpenChange={handleDialogClose}>
      <DialogContent className="grid grid-cols-2 gap-8 sm:p-12 max-w-[90vw] sm:max-w-[80vw] lg:max-w-[70vw]">
        <DialogHeader className="sr-only">
          <DialogTitle>Product Details</DialogTitle>
          <DialogDescription>
            View detailed information about the selected product.
          </DialogDescription>
        </DialogHeader>
        <div className="relative overflow-hidden rounded-lg">
          <img
            src={productDetails?.image}
            alt={productDetails?.title}
            width={600}
            height={600}
            className="aspect-square w-full object-cover"
          />
        </div>
        <div className="">
          <div className="space-y-3">
            <h1 className="text-3xl font-extrabold">{productDetails?.title}</h1>
            <p className="text-muted-foreground text-2xl">
              {productDetails?.description}
            </p>
          </div>
          <div className="flex items-center justify-between">
            <p
              className={`text-3xl font-bold text-primary ${
                productDetails?.salePrice > 0 ? "line-through" : ""
              }`}
            >
              ${productDetails?.price}
            </p>
            {productDetails?.salePrice > 0 ? (
              <p className="text-2xl font-bold text-muted-foreground">
                ${productDetails?.salePrice}
              </p>
            ) : null}
          </div>
          <div className="flex items-center gap-2 py-3">
            <div className="flex items-center gap-0.5">
              <StarRatingComponent rating={averageReview} />
            </div>
            <span className="text-muted-foreground">
              ({averageReview.toFixed(2)})
            </span>
          </div>

          {/* Seller / Store Branding Info */}
          {productDetails?.seller && (
            <div className="py-4 p-4 border border-orange-100 rounded-xl bg-orange-50/30 space-y-2.5">
              <h3 className="font-extrabold text-sm text-orange-800 uppercase tracking-wider flex items-center gap-1.5">
                🏪 Tailoring Vendor Information
              </h3>
              <div className="text-xs text-slate-700 space-y-1.5">
                <p className="font-semibold text-sm text-slate-900">
                  {productDetails.seller.shopName}
                </p>
                {productDetails.seller.description && (
                  <p className="text-slate-500 italic">
                    "{productDetails.seller.description}"
                  </p>
                )}
                {productDetails.seller.location && (
                  <p className="flex items-center gap-1">
                    <span className="font-bold">📍 Fitting Location:</span>{" "}
                    {productDetails.seller.location.city}, {productDetails.seller.location.address}
                  </p>
                )}
                {productDetails.seller.phone && (
                  <p className="flex items-center gap-1">
                    <span className="font-bold">📞 Phone:</span>{" "}
                    {productDetails.seller.phone}
                  </p>
                )}
                
                {/* Social media contact links */}
                {(productDetails.seller.socialLinks?.telegram || 
                  productDetails.seller.socialLinks?.whatsapp || 
                  productDetails.seller.socialLinks?.facebook) && (
                  <div className="flex items-center gap-3 py-1">
                    <span className="font-bold">💬 Connect:</span>
                    {productDetails.seller.socialLinks?.telegram && (
                      <a 
                        href={`https://t.me/${productDetails.seller.socialLinks.telegram}`} 
                        target="_blank" 
                        rel="noreferrer"
                        className="text-sky-600 hover:underline font-semibold"
                      >
                        Telegram
                      </a>
                    )}
                    {productDetails.seller.socialLinks?.whatsapp && (
                      <a 
                        href={`https://wa.me/${productDetails.seller.socialLinks.whatsapp}`} 
                        target="_blank" 
                        rel="noreferrer"
                        className="text-emerald-600 hover:underline font-semibold"
                      >
                        WhatsApp
                      </a>
                    )}
                    {productDetails.seller.socialLinks?.facebook && (
                      <a 
                        href={`https://${productDetails.seller.socialLinks.facebook}`} 
                        target="_blank" 
                        rel="noreferrer"
                        className="text-blue-600 hover:underline font-semibold"
                      >
                        Facebook
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Delivery & Logistics Details */}
          {productDetails?.deliveryOptions && (
            <div className="py-4 p-4 border border-slate-100 rounded-xl bg-slate-50/50 space-y-2">
              <h3 className="font-bold text-xs text-slate-500 uppercase tracking-wider">
                📦 Shipping & Fitting Logistics
              </h3>
              <div className="text-xs text-slate-700 space-y-1">
                <p>
                  <span className="font-bold">Estimated Delivery:</span>{" "}
                  {productDetails.deliveryOptions.estimatedDays || 3} business days
                </p>
                <p>
                  <span className="font-bold">Delivery Cost:</span>{" "}
                  {productDetails.deliveryOptions.deliveryFee > 0 
                    ? `$${productDetails.deliveryOptions.deliveryFee}` 
                    : "Free Fitting Room Delivery"}
                </p>
                <p>
                  <span className="font-bold">Local Pickup:</span>{" "}
                  {productDetails.deliveryOptions.pickupAvailable 
                    ? "Available at tailors showroom" 
                    : "Not available for direct pickup"}
                </p>
              </div>
            </div>
          )}

          <div className="py-5">
            {productDetails?.totalStock === 0 ? (
              <Button className="w-full opacity-60 cursor-not-allowed">
                Out of Stock
              </Button>
            ) : (
              <Button
                className="w-full"
                onClick={() =>
                  handleAddToCart(
                    productDetails?._id,
                    productDetails?.totalStock
                  )
                }
              >
                Add to Cart
              </Button>
            )}
          </div>
          <Separator />
          <div className="max-h-[300px] overflow-auto">
            <h2 className="text-xl font-bold mb-4">Reviews</h2>
            <div className="grid gap-6">
              {reviews && reviews.length > 0 ? (
                reviews.map((reviewItem) => (
                  <div className="flex gap-4">
                    <Avatar className="w-10 h-10 border">
                      <AvatarFallback>
                        {reviewItem?.userName[0].toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="grid gap-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold">{reviewItem?.userName}</h3>
                      </div>
                      <div className="flex items-center gap-0.5">
                        <StarRatingComponent rating={reviewItem?.reviewValue} />
                      </div>
                      <p className="text-muted-foreground">
                        {reviewItem.reviewMessage}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <h1>No Reviews</h1>
              )}
            </div>
            <div className="py-6 flex-col flex gap-2">
              <Label>Write a review</Label>
              <div className="flex gap-1">
                <StarRatingComponent
                  rating={rating}
                  handleRatingChange={handleRatingChange}
                />
              </div>
              <Input
                name="reviewMsg"
                value={reviewMsg}
                onChange={(event) => setReviewMsg(event.target.value)}
                placeholder="Write a review..."
              />
              <Button
                onClick={handleAddReview}
                disabled={reviewMsg.trim() === ""}
              >
                Submit
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default ProductDetailsDialog;
