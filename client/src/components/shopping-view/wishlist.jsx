import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Heart, Trash2, ShoppingCart } from "lucide-react";
import { fetchWishlist, removeFromWishlist } from "@/store/shop/wishlist-slice";
import { addToCart, fetchCartItems } from "@/store/shop/cart-slice";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { categoryOptionsMap } from "@/config";

export default function WishlistTab() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useSelector((s) => s.auth);
  const { items, isLoading } = useSelector((s) => s.shopWishlist);

  useEffect(() => {
    dispatch(fetchWishlist());
  }, [dispatch]);

  const handleRemove = (id) => {
    dispatch(removeFromWishlist(id));
    toast({ title: "Removed from wishlist" });
  };

  const handleAddToCart = (productId) => {
    dispatch(addToCart({ userId: user?.id, productId, quantity: 1 })).then((res) => {
      if (res?.payload?.success) {
        dispatch(fetchCartItems(user?.id));
        toast({ title: "Added to cart" });
      }
    });
  };

  if (isLoading && items.length === 0) {
    return <p className="py-8 text-center text-sm text-slate-400">Loading your wishlist…</p>;
  }

  if (!items || items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <Heart className="mb-3 h-10 w-10 text-slate-300" />
        <p className="font-semibold text-slate-600">Your wishlist is empty</p>
        <p className="mt-1 text-sm text-slate-400">Tap the heart on any product to save it here.</p>
        <Button className="mt-4 bg-blue-600 hover:bg-blue-700" onClick={() => navigate("/shop/listing")}>
          Browse products
        </Button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 py-4 sm:grid-cols-2">
      {items.map((p) => (
        <div key={p._id} className="flex gap-3 rounded-xl border border-slate-200 p-3">
          <img
            src={p.image}
            alt={p.title}
            className="h-24 w-24 shrink-0 cursor-pointer rounded-lg object-cover"
            onClick={() => navigate("/shop/listing")}
          />
          <div className="flex min-w-0 flex-1 flex-col">
            <h3 className="truncate font-bold text-slate-900">{p.title}</h3>
            <p className="text-xs text-slate-500">{categoryOptionsMap[p.category] || p.category}</p>
            {p.seller?.shopName && (
              <p className="mt-0.5 text-[11px] font-bold uppercase text-blue-700">🏪 {p.seller.shopName}</p>
            )}
            <p className="mt-1 font-black text-slate-900">${p.salePrice > 0 ? p.salePrice : p.price}</p>
            <div className="mt-auto flex gap-2 pt-2">
              <Button size="sm" className="bg-blue-600 hover:bg-blue-700" onClick={() => handleAddToCart(p._id)}>
                <ShoppingCart className="mr-1 h-3.5 w-3.5" /> Add
              </Button>
              <Button size="sm" variant="ghost" className="text-red-500 hover:bg-red-50" onClick={() => handleRemove(p._id)}>
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
