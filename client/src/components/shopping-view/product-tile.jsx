import { Card, CardContent, CardFooter } from "../ui/card";
import { Button } from "../ui/button";
import { brandOptionsMap, categoryOptionsMap } from "@/config";
import { Badge } from "../ui/badge";
import { Heart } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { addToWishlist, removeFromWishlist } from "@/store/shop/wishlist-slice";
import { useToast } from "../ui/use-toast";
import fallbackProductImage from "@/assets/suit (1).png";

function ShoppingProductTile({
  product,
  handleGetProductDetails,
  handleAddtoCart,
}) {
  const dispatch = useDispatch();
  const { toast } = useToast();
  const { isAuthenticated } = useSelector((state) => state.auth);
  const wishlistIds = useSelector((state) => state.shopWishlist.ids);
  const inWishlist = wishlistIds.includes(product?._id);

  function handleWishlistToggle(e) {
    e.stopPropagation();
    if (!isAuthenticated) {
      toast({ title: "Please log in to save items", variant: "destructive" });
      return;
    }
    if (inWishlist) {
      dispatch(removeFromWishlist(product._id));
      toast({ title: "Removed from wishlist" });
    } else {
      dispatch(addToWishlist(product._id));
      toast({ title: "Saved to wishlist" });
    }
  }

  return (
    <Card className="w-full max-w-sm mx-auto">
      <div onClick={() => handleGetProductDetails(product?._id)}>
        <div className="relative">
          <img
            src={product?.image || fallbackProductImage}
            alt={product?.title}
            className="w-full h-[300px] object-cover rounded-t-lg"
          />
          {/* Wishlist heart */}
          <button
            type="button"
            onClick={handleWishlistToggle}
            aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
            className="absolute top-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-sm transition hover:bg-white"
          >
            <Heart
              className={`h-5 w-5 ${inWishlist ? "fill-red-500 text-red-500" : "text-slate-500"}`}
            />
          </button>
          {product?.totalStock === 0 ? (
            <Badge className="absolute top-2 left-2 bg-red-500 hover:bg-red-600">
              Out Of Stock
            </Badge>
          ) : product?.totalStock < 10 ? (
            <Badge className="absolute top-2 left-2 bg-red-500 hover:bg-red-600">
              {`Only ${product?.totalStock} items left`}
            </Badge>
          ) : product?.salePrice > 0 ? (
            <Badge className="absolute top-2 left-2 bg-red-500 hover:bg-red-600">
              Sale
            </Badge>
          ) : null}
        </div>
        <CardContent className="p-4">
          <h2 className="text-xl font-bold mb-1.5">{product?.title}</h2>
          {product?.seller?.shopName ? (
            <div className="flex items-center gap-1 mb-2.5 text-xs text-blue-700 font-extrabold uppercase tracking-wide">
              <span className="bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                🏪 {product.seller.shopName}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1 mb-2.5 text-xs text-gray-500 font-bold uppercase tracking-wide">
              <span className="bg-gray-100 px-2 py-0.5 rounded border border-gray-200">
                🏪 Hachaaluu Protocols
              </span>
            </div>
          )}
          <div className="flex justify-between items-center mb-2">
            <span className="text-[16px] text-muted-foreground">
              {categoryOptionsMap[product?.category]}
            </span>
            <span className="text-[16px] text-muted-foreground">
              {brandOptionsMap[product?.brand]}
            </span>
          </div>
          <div className="flex justify-between items-center mb-2">
            <span
              className={`${
                product?.salePrice > 0 ? "line-through" : ""
              } text-lg font-semibold text-primary`}
            >
              ${product?.price}
            </span>
            {product?.salePrice > 0 ? (
              <span className="text-lg font-semibold text-primary">
                ${product?.salePrice}
              </span>
            ) : null}
          </div>
        </CardContent>
      </div>
      <CardFooter>
        {product?.totalStock === 0 ? (
          <Button className="w-full opacity-60 cursor-not-allowed">
            Out Of Stock
          </Button>
        ) : (
          <Button
            onClick={() => handleAddtoCart(product?._id, product?.totalStock)}
            className="w-full"
          >
            Add to cart
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}

export default ShoppingProductTile;
