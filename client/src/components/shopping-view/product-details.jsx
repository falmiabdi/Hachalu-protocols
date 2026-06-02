import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2, Loader, MessageCircle, ShoppingCart, Trash2, Settings, ExternalLink, Mail, Send } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { textarea } from "framer-motion";
import axios from "axios";
import { useId } from "react";

function ProductDetails() {
  const { productId } = useParams();
  const [productDetails, setProductDetails] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [open, setOpen] = useState(false);
  const [cartQuantity, setCartQuantity] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const descriptionId = useId();

  /* ─────────────────────────────────────────────────────────────
   FETCH PRODUCT DETAILS
   ───────────────────────────────────────────────────────────── */
  useEffect(() => {
    const fetchProductDetails = async () => {
      setIsLoading(true);
      try {
        const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/products/${productId}`, {
          withCredentials: true,
        });

        if (res.data?.success) {
          setProductDetails(res.data.product);
          // Fetch related products (same category, excluding current product)
          const relatedRes = await axios.get(
            `${import.meta.env.VITE_API_URL}/api/products?category=${productDetails.category}&limit=4`,
            {
              withCredentials: true,
            }
          );
          if (relatedRes.data?.success) {
            setRelatedProducts(
              relatedRes.data.products.filter((p) => p._id !== productId)
            );
          }
        } else {
          setError(res.data?.message || "Failed to fetch product details");
        }
      } catch (e) {
        console.error("[ProductDetails]", e);
        setError("An error occurred while fetching product details");
      } finally {
        setIsLoading(false);
      }
    };

    if (productId) {
      fetchProductDetails();
    }
  }, [productId]);

  /* ─────────────────────────────────────────────────────────────
   ADD TO CART
   ───────────────────────────────────────────────────────────── */
  const handleAddToCart = async () => {
    if (!productDetails) return;

    setIsLoading(true);
    try {
      const res = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/cart`,
        {
          productId: productDetails._id,
          quantity: cartQuantity,
        },
        {
          withCredentials: true,
        }
      );

      if (res.data?.success) {
        setSuccess("Product added to cart");
        setCartQuantity(1);
        setOpen(false);
      } else {
        setError(res.data?.message || "Failed to add product to cart");
      }
    } catch (e) {
      console.error("[ProductDetails] Add to Cart Error:", e);
      setError("An error occurred while adding to cart");
    } finally {
      setIsLoading(false);
    }
  };

  /* ─────────────────────────────────────────────────────────────
   HANDLERS
   ───────────────────────────────────────────────────────────── */
  const handleDialogClose = () => {
    setOpen(false);
    setCartQuantity(1);
  };

  /* ─────────────────────────────────────────────────────────────
   RENDER
   ───────────────────────────────────────────────────────────── */
  if (isLoading && !productDetails) {
    return (
      <div className="text-center py-12">
        <Loader className="h-8 w-8" />
        <p className="mt-4">Loading product details...</p>
      </div>
    );
  }

  if (!productDetails) {
    return (
      <div className="text-center py-12">
        <p>Product not found</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Product Image */}
      <div className="relative aspect-w-1 aspect-h-1 w-full overflow-hidden rounded-lg bg-gray-50">
        <img
          src={productDetails.image}
          alt={productDetails.title}
          className="h-full w-full object-cover object-center"
        />
      </div>

      {/* Product Info */}
      <div className="space-y-6">
        <div className="space-y-3">
          <h1 className="text-3xl font-extrabold">{productDetails.title}</h1>
          <p className="text-muted-foreground text-2xl">
            {productDetails.description}
          </p>
        </div>

        <div className="flex items-center justify-between">
          <p className="text-2xl font-bold">
            ${((productDetails.price - (productDetails.price * productDetails.discount) / 100) / 100).toFixed(2)}
          </p>
          <Button
            onClick={handleAddToCart}
            disabled={isLoading}
            className="btn-primary"
          >
            {isLoading ? "Adding..." : "Add to Cart"}
          </Button>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <MessageCircle className="h-4 w-4" />
              <span>{productDetails.rating} ({productDetails.totalRatings} reviews)</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <ShoppingCart className="h-4 w-4" />
              <span>{productDetails.sold} sold</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-2">
                <Settings className="h-4 w-4" />
                <span className="font-medium">Category:</span>
                <span>{productDetails.category}</span>
              </div>
              <div className="flex items-center gap-2">
                <ExternalLink className="h-4 w-4" />
                <span className="font-medium">SKU:</span>
                <span>{productDetails.sku}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Send className="h-4 w-4" />
              <a
                href={`https://wa.me/${process.env.VITE_WHATSAPP_NUMBER}?text=Hello,%20I%20am%20interested%20in%20${encodeURIComponent(
                  productDetails.title
                )}%20from%20SuitGebeya.%20Can%20you%20provide%20more%20details?`}
                className="underline"
                target="_blank"
                rel="noreferrer"
              >
                WhatsApp Inquiry
              </a>
            </div>
          </div>
        </div>

        {/* Quantity Selector */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Quantity</span>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                onClick={() => setCartQuantity((prev) => Math.max(1, prev - 1))}
                disabled={cartQuantity <= 1}
                className="w-10 h-10"
              >
                <Settings className="h-4 w-4" />
              </Button>
              <Input
                type="number"
                value={cartQuantity}
                onChange={(e) => setCartQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-16 text-center"
                min="1"
                step="1"
              />
              <Button
                variant="ghost"
                onClick={() => setCartQuantity((prev) => prev + 1)}
                className="w-10 h-10"
              >
                <Settings className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <p className="text-xs text-gray-500">
            Maximum {productDetails.stock} available
          </p>
        </div>
      </div>

      {/* Related Products */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-[#171e2b]">You May Also Like</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {relatedProducts.map((product) => (
            <Card key={product._id} className="border border-gray-100 hover:border-primary transition-colors">
              <CardContent className="p-4">
                <div className="aspect-w-1 aspect-h-1 w-full overflow-hidden rounded-lg bg-gray-50">
                  <img
                    src={product.image}
                    alt={product.title}
                    className="h-full w-full object-cover object-center"
                  />
                </div>
                <div className="pt-4">
                  <h3 className="text-lg font-semibold">{product.title}</h3>
                  <p className="text-muted-foreground mt-1">
                    {product.description}
                  </p>
                  <div className="mt-2 flex items-center justify-between">
                    <p className="font-bold">
                      ${((product.price - (product.price * product.discount) / 100) / 100).toFixed(2)}
                    </p>
                    <Button
                      onClick={() => {
                        setCartQuantity(1);
                        setOpen(true);
                      }}
                      variant="outline"
                      className="btn-outline"
                    >
                      Quick View
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>

    {/* Dialog */}
    <Dialog open={open} onOpenChange={handleDialogClose}>
      <DialogContent className="grid grid-cols-2 gap-8 sm:p-12 max-w-[90vw] sm:max-w-[80vw] lg:max-w-[70vw]" descriptionId={descriptionId}>
        <DialogHeader className="sr-only">
          <DialogTitle>Product Details</DialogTitle>
          <DialogDescription id={descriptionId}>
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
            <p className="text-2xl font-bold">
              ${((productDetails?.price - (productDetails?.price * productDetails?.discount) / 100) / 100).toFixed(2)}
            </p>
            <Button
              onClick={handleAddToCart}
              disabled={isLoading}
              className="btn-primary"
            >
              {isLoading ? "Adding..." : "Add to Cart"}
            </Button>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <MessageCircle className="h-4 w-4" />
                <span>{productDetails?.rating} ({productDetails?.totalRatings} reviews)</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <ShoppingCart className="h-4 w-4" />
                <span>{productDetails?.sold} sold</span>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  <Settings className="h-4 w-4" />
                  <span className="font-medium">Category:</span>
                  <span>{productDetails?.category}</span>
                </div>
                <div className="flex items-center gap-2">
                  <ExternalLink className="h-4 w-4" />
                  <span className="font-medium">SKU:</span>
                  <span>{productDetails?.sku}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Send className="h-4 w-4" />
                <a
                  href={`https://wa.me/${process.env.VITE_WHATSAPP_NUMBER}?text=Hello,%20I%20am%20interested%20in%20${encodeURIComponent(
                    productDetails?.title
                  )}%20from%20SuitGebeya.%20Can%20you%20provide%20more%20details?`}
                  className="underline"
                  target="_blank"
                  rel="noreferrer"
                >
                  WhatsApp Inquiry
                </a>
              </div>
            </div>
          </div>

          {/* Quantity Selector */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Quantity</span>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  onClick={() => setCartQuantity((prev) => Math.max(1, prev - 1))}
                  disabled={cartQuantity <= 1}
                  className="w-10 h-10"
                >
                  <Settings className="h-4 w-4" />
                </Button>
                <Input
                  type="number"
                  value={cartQuantity}
                  onChange={(e) => setCartQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-16 text-center"
                  min="1"
                  step="1"
                />
                <Button
                  variant="ghost"
                  onClick={() => setCartQuantity((prev) => prev + 1)}
                  className="w-10 h-10"
                >
                  <Settings className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <p className="text-xs text-gray-500">
              Maximum {productDetails?.stock} available
            </p>
          </div>
        </div>
      </div>
      
    </Dialog>
  );
}

export default ProductDetails;