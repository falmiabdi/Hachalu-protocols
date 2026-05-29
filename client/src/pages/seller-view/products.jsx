import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchSellerProducts } from "@/store/seller/products-slice";
import { ShoppingBag, PlusCircle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function SellerProducts() {
  const dispatch = useDispatch();
  const { productList, isLoading } = useSelector((state) => state.sellerProducts);

  useEffect(() => {
    dispatch(fetchSellerProducts());
  }, [dispatch]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-row justify-between items-center pb-4 border-b border-gray-100">
        <div>
          <h1 className="text-3xl font-extrabold text-[#171e2b] tracking-tight">Shop Inventory</h1>
          <p className="text-gray-400 font-semibold text-xs mt-1">Manage and add products for your storefront.</p>
        </div>
        <Button className="bg-[#171e2b] text-[#ddb3a3] hover:bg-[#171e2b]/90 font-bold flex gap-2 items-center rounded-lg shadow-md accent-button">
          <PlusCircle className="w-5 h-5" />
          <span>Add Product</span>
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          <Skeleton className="h-64 bg-gray-200" />
          <Skeleton className="h-64 bg-gray-200" />
          <Skeleton className="h-64 bg-gray-200" />
        </div>
      ) : productList.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-16 bg-white border border-dashed rounded-xl shadow-sm">
          <div className="p-4 bg-[#ddb3a3]/10 rounded-full text-[#ddb3a3] mb-4">
            <ShoppingBag className="w-12 h-12" />
          </div>
          <h2 className="text-[#171e2b] font-bold text-lg">No Products Added Yet</h2>
          <p className="text-gray-400 font-medium text-sm mt-1 max-w-sm text-center">
            Click the button above to post your first storefront product listing!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {productList.map((product) => (
            <Card
              key={product._id}
              className="overflow-hidden border border-gray-100 bg-white rounded-xl shadow-sm hover:shadow-md transform hover:scale-102 transition-all duration-300 animate-scale-hover cursor-pointer"
            >
              <div className="relative h-48 bg-slate-100 flex items-center justify-center overflow-hidden">
                {product.image ? (
                  <img
                    src={product.image}
                    alt={product.title}
                    className="object-cover w-full h-full"
                  />
                ) : (
                  <ShoppingBag className="w-16 h-16 text-gray-300" />
                )}
                {product.stockStatus === "out_of_stock" && (
                  <div className="absolute top-2 right-2 bg-red-500 text-white text-xxs font-black px-2 py-0.5 rounded shadow">
                    Out of Stock
                  </div>
                )}
              </div>
              <CardContent className="p-4">
                <h3 className="font-bold text-[#171e2b] truncate text-base">{product.title}</h3>
                <p className="text-gray-400 text-xxs font-bold uppercase tracking-wider mt-1">{product.category}</p>
                <div className="flex justify-between items-center mt-4">
                  <span className="text-[#171e2b] font-black text-lg">${product.price.toFixed(2)}</span>
                  <div className={`px-2 py-0.5 rounded text-xxs font-bold border ${
                    product.stockStatus === "in_stock"
                      ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                      : product.stockStatus === "low_stock"
                      ? "bg-amber-50 text-amber-600 border-amber-100"
                      : "bg-rose-50 text-rose-600 border-rose-100"
                  }`}>
                    {product.stockStatus === "in_stock" ? "In Stock" : product.stockStatus === "low_stock" ? "Low Stock" : "Out of Stock"}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default SellerProducts;
