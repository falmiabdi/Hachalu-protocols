import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { brandOptionsMap, categoryOptionsMap } from "@/config";
import fallbackProductImage from "@/assets/suit (1).png";
import { CheckCircle2, Star, Truck } from "lucide-react";
import { useSelector } from "react-redux";
import { ChatDialog } from "@/components/common/chat-panel";
import UserAvatar from "@/components/common/user-avatar";
import VerifiedBadge from "@/components/common/verified-badge";
import TierBadge from "@/components/common/tier-badge";

function formatMoney(value) {
  const amount = Number(value || 0);

  return `ETB ${amount.toLocaleString("en-US")}`;
}

function ProductDetailsDialog({ open, setOpen, productDetails }) {
  const { isAuthenticated } = useSelector((state) => state.auth);
  if (!productDetails) return null;

  const salePrice = Number(productDetails?.salePrice || 0);
  const price = Number(productDetails?.price || 0);
  const activePrice = salePrice > 0 ? salePrice : price;
  const isOutOfStock = Number(productDetails?.totalStock || 0) === 0;
  const sellerName =
    productDetails?.seller?.shopName ||
    productDetails?.seller?.businessName ||
    "Hachaaluu Protocols";
  const sellerId = productDetails?.seller?._id || productDetails?.seller;
  const sellerVerified = !!productDetails?.seller?.isVerified;
  const sellerTier = productDetails?.seller?.badgeTier || "none";
  const sellerAvatar =
    productDetails?.seller?.profileImage || productDetails?.seller?.logo || "";
  const deliveryOptions = productDetails?.deliveryOptions || {};

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="max-h-[92vh] overflow-y-auto p-0 sm:max-w-[900px]"
        descriptionId="product-details-description"
      >
        <div className="grid gap-0 md:grid-cols-[0.95fr_1.05fr]">
          <div className="relative min-h-[320px] bg-slate-100">
            <img
              src={productDetails?.image || fallbackProductImage}
              alt={productDetails?.title || "Product image"}
              className="h-full max-h-[560px] w-full object-cover object-top md:min-h-full"
            />
            {isOutOfStock ? (
              <Badge className="absolute left-4 top-4 bg-red-600 hover:bg-red-600">
                Out Of Stock
              </Badge>
            ) : salePrice > 0 ? (
              <Badge className="absolute left-4 top-4 bg-red-600 hover:bg-red-600">
                Sale
              </Badge>
            ) : (
              <Badge className="absolute left-4 top-4 bg-emerald-600 hover:bg-emerald-600">
                In Stock
              </Badge>
            )}
          </div>

          <div className="flex flex-col gap-5 p-6 md:p-8">
            <DialogHeader className="space-y-3 pr-8 text-left">
              <div className="flex flex-wrap gap-2">
                {productDetails?.category ? (
                  <Badge variant="secondary">
                    {categoryOptionsMap[productDetails.category] ||
                      productDetails.category}
                  </Badge>
                ) : null}
                {productDetails?.brand ? (
                  <Badge variant="outline">
                    {brandOptionsMap[productDetails.brand] ||
                      productDetails.brand}
                  </Badge>
                ) : null}
              </div>
              <DialogTitle className="text-2xl font-extrabold leading-tight text-slate-950 md:text-3xl">
                {productDetails?.title}
              </DialogTitle>
              <DialogDescription
                id="product-details-description"
                className="text-sm leading-6 text-slate-600"
              >
                {productDetails?.description || "No description available."}
              </DialogDescription>
            </DialogHeader>

            <div className="flex items-end gap-3 border-y py-4">
              <span className="text-3xl font-extrabold text-slate-950">
                {formatMoney(activePrice)}
              </span>
              {salePrice > 0 ? (
                <span className="pb-1 text-lg font-semibold text-slate-400 line-through">
                  {formatMoney(price)}
                </span>
              ) : null}
            </div>

            <div className="grid gap-3 text-sm text-slate-700 sm:grid-cols-2">
              <div className="flex items-center gap-2 rounded-md border p-3 sm:col-span-2">
                <UserAvatar
                  src={sellerAvatar}
                  name={sellerName}
                  tier={sellerTier}
                  verified={sellerVerified}
                  size="sm"
                />
                <span className="font-semibold">{sellerName}</span>
                {sellerVerified && <VerifiedBadge size="sm" showLabel={false} />}
                <TierBadge tier={sellerTier} size="sm" showLabel={false} />
              </div>
              <div className="flex items-center gap-2 rounded-md border p-3">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                <span className="font-semibold">
                  {Number(productDetails?.averageReview || 0).toFixed(1)} rating
                </span>
              </div>
              <div className="flex items-center gap-2 rounded-md border p-3">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span className="font-semibold">
                  {isOutOfStock
                    ? "Unavailable"
                    : `${productDetails?.totalStock || 0} in stock`}
                </span>
              </div>
              <div className="flex items-center gap-2 rounded-md border p-3">
                <Truck className="h-4 w-4 text-blue-600" />
                <span className="font-semibold">
                  {deliveryOptions?.available === false
                    ? "Pickup only"
                    : `${deliveryOptions?.estimatedDays || 3} day delivery`}
                </span>
              </div>
            </div>

            <div className="rounded-md bg-slate-50 p-4 text-sm leading-6 text-slate-600">
              <div className="font-bold text-slate-950">Delivery details</div>
              <div>
                Delivery fee: {formatMoney(deliveryOptions?.deliveryFee || 0)}
              </div>
              <div>
                Local pickup:{" "}
                {deliveryOptions?.pickupAvailable ? "Available" : "Not available"}
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              {isAuthenticated && sellerId && (
                <ChatDialog
                  context={{ context: "shop", sellerId }}
                  label={`Message ${sellerName}`}
                  triggerClassName="flex-1 justify-center"
                />
              )}
              <Button onClick={() => setOpen(false)} className="flex-1 bg-blue-600 hover:bg-blue-700">
                Continue Shopping
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default ProductDetailsDialog;
