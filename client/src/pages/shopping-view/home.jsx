import { Button } from "@/components/ui/button";
import { ChevronLeftIcon, ChevronRightIcon, ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAllFilteredProducts, fetchProductDetails } from "@/store/shop/products-slice";
import ShoppingProductTile from "@/components/shopping-view/product-tile";
import { useNavigate } from "react-router-dom";
import { addToCart, fetchCartItems } from "@/store/shop/cart-slice";
import { useToast } from "@/components/ui/use-toast";
import ProductDetailsDialog from "@/components/shopping-view/product-details";
import { getFeatureImages } from "@/store/common-slice";
import AuthPromptDialog from "@/components/common/auth-prompt-dialog";

function ShoppingHome() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const { productList, productDetails } = useSelector((state) => state.shopProducts);
  const { featureImageList } = useSelector((state) => state.commonFeature);
  const [openDetailsDialog, setOpenDetailsDialog] = useState(false);
  const [openAuthPrompt, setOpenAuthPrompt] = useState(false);
  const [authPromptMessage, setAuthPromptMessage] = useState("");
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { toast } = useToast();

  function handleNavigateToListingPage(categoryId) {
    sessionStorage.removeItem("filters");
    const currentFilter = { category: [categoryId] };
    sessionStorage.setItem("filters", JSON.stringify(currentFilter));
    navigate(`/shop/listing`);
  }

  function handleGetProductDetails(getCurrentProductId) {
    if (!user) {
      setAuthPromptMessage("Please log in or register to view full suit specifications, sizing guides, vendor details, and reviews.");
      setOpenAuthPrompt(true);
      return;
    }
    dispatch(fetchProductDetails(getCurrentProductId));
  }

  function handleAddtoCart(getCurrentProductId) {
    if (!user) {
      setAuthPromptMessage("Please log in or register to customize your size, color, add items to your cart, and place your graduation suit order.");
      setOpenAuthPrompt(true);
      return;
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
        toast({ title: "Product is added to cart" });
      }
    });
  }

  useEffect(() => {
    if (productDetails !== null) setOpenDetailsDialog(true);
  }, [productDetails]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prevSlide) => (prevSlide + 1) % (featureImageList?.length || 1));
    }, 15000);
    return () => clearInterval(timer);
  }, [featureImageList]);

  useEffect(() => {
    dispatch(fetchAllFilteredProducts({ filterParams: {}, sortParams: "price-lowtohigh" }));
    dispatch(getFeatureImages());
  }, [dispatch]);

  // Visual Banner Data matching the reference image
  const categoryBanners = [
    { id: "mens_suits", label: "MENS SUITS", bg: "bg-slate-800" },
    { id: "traditional_formal", label: "TRADITIONAL", bg: "bg-slate-700" },
    { id: "mens_suits", label: "TUXEDOS", bg: "bg-slate-900" },
    { id: "womens_suits", label: "BLAZERS", bg: "bg-slate-800" },
    { id: "kids_formal", label: "YOUTH SUITS", bg: "bg-slate-700" },
    { id: "suit_accessories", label: "ACCESSORIES", bg: "bg-slate-900" },
  ];

  // Helper to filter products for the rows
  const getProductsForCategory = (catId) => {
    return productList?.filter(p => p.category === catId) || [];
  };

  // If we don't have enough categorized products (since it's a dev db), just split the list for display purposes
  const smartestSuits = productList?.slice(0, 5) || [];
  const luxuryFormal = productList?.slice(5, 10) || [];
  const stunningAccessories = productList?.slice(10, 15) || [];

  return (
    <div className="flex flex-col min-h-screen bg-white">
      {/* 1. Hero Carousel */}
      <div className="relative w-full h-[500px] md:h-[650px] overflow-hidden bg-[#0a1128]">
        {featureImageList && featureImageList.length > 0 ? (
          featureImageList.map((slide, index) => (
            <img
              src={slide?.image}
              key={index}
              className={`${
                index === currentSlide ? "opacity-100" : "opacity-0"
              } absolute top-0 left-0 w-full h-full object-cover transition-opacity duration-1000`}
            />
          ))
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-white p-8 text-center bg-gradient-to-b from-[#0a1128] to-slate-900">
            <h1 className="text-4xl md:text-6xl font-extrabold uppercase tracking-widest mb-4">The SuitGebeya Standard</h1>
            <p className="text-lg md:text-2xl font-light">Premium Graduation & Formal Wear</p>
          </div>
        )}
        
        {featureImageList && featureImageList.length > 1 && (
          <>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setCurrentSlide((prev) => (prev - 1 + featureImageList.length) % featureImageList.length)}
              className="absolute top-1/2 left-4 transform -translate-y-1/2 bg-white/10 hover:bg-white/20 border-white/20 text-white"
            >
              <ChevronLeftIcon className="w-6 h-6" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setCurrentSlide((prev) => (prev + 1) % featureImageList.length)}
              className="absolute top-1/2 right-4 transform -translate-y-1/2 bg-white/10 hover:bg-white/20 border-white/20 text-white"
            >
              <ChevronRightIcon className="w-6 h-6" />
            </Button>
          </>
        )}
      </div>

      {/* 2. Top Categories Banner Grid */}
      <section className="py-2 bg-white">
        <div className="w-full">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-1 px-1">
            {categoryBanners.map((banner, idx) => (
              <div 
                key={idx} 
                onClick={() => handleNavigateToListingPage(banner.id)}
                className={`relative h-48 md:h-64 cursor-pointer overflow-hidden group ${banner.bg}`}
              >
                {/* Fallback pattern/gradient if no image */}
                <div className="absolute inset-0 opacity-50 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-white/10 to-transparent mix-blend-overlay"></div>
                
                {/* Dark gradient at bottom for text readability */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent transition-opacity duration-300 group-hover:from-black/90"></div>
                
                {/* Content */}
                <div className="absolute bottom-0 w-full p-4 flex justify-center pb-6">
                  <h3 className="text-white font-extrabold text-xl tracking-widest uppercase text-center transform transition-transform duration-300 group-hover:-translate-y-2">
                    {banner.label}
                  </h3>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. The Smartest Suits (Horizontal Row) */}
      <ProductRowSection 
        title="The Smartest Suits" 
        products={smartestSuits} 
        handleGetProductDetails={handleGetProductDetails}
        handleAddtoCart={handleAddtoCart}
        onViewAll={() => handleNavigateToListingPage("mens_suits")}
      />

      {/* 4. Luxury Formal Wear (Horizontal Row) */}
      <ProductRowSection 
        title="Luxury Formal Wear" 
        products={luxuryFormal} 
        handleGetProductDetails={handleGetProductDetails}
        handleAddtoCart={handleAddtoCart}
        onViewAll={() => handleNavigateToListingPage("womens_suits")}
        bg="bg-slate-50"
      />

      {/* 5. Stunning Accessories (Horizontal Row) */}
      <ProductRowSection 
        title="Stunning Accessories" 
        products={stunningAccessories} 
        handleGetProductDetails={handleGetProductDetails}
        handleAddtoCart={handleAddtoCart}
        onViewAll={() => handleNavigateToListingPage("suit_accessories")}
      />

      <ProductDetailsDialog
        open={openDetailsDialog}
        setOpen={setOpenDetailsDialog}
        productDetails={productDetails}
      />
      <AuthPromptDialog
        open={openAuthPrompt}
        setOpen={setOpenAuthPrompt}
        message={authPromptMessage}
      />
    </div>
  );
}

// Reusable Horizontal Product Row Component
function ProductRowSection({ title, products, handleGetProductDetails, handleAddtoCart, onViewAll, bg = "bg-white" }) {
  if (!products || products.length === 0) return null;
  
  return (
    <section className={`py-16 ${bg} border-t border-slate-100`}>
      <div className="container mx-auto px-4 md:px-8">
        <div className="flex justify-between items-end mb-8 border-b border-slate-200 pb-4">
          <h2 className="text-2xl md:text-3xl font-extrabold text-[#0a1128] tracking-tight uppercase">
            {title}
          </h2>
          <Button onClick={onViewAll} variant="ghost" className="text-orange-600 hover:text-orange-700 hover:bg-orange-50 font-bold text-sm hidden sm:flex">
            View All <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
        
        {/* Horizontal Scroll Container */}
        <div className="flex overflow-x-auto gap-6 pb-8 pt-2 scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent snap-x">
          {products.map((productItem) => (
            <div key={productItem._id || productItem.id} className="min-w-[280px] max-w-[280px] snap-start shrink-0">
              <ShoppingProductTile
                product={productItem}
                handleGetProductDetails={handleGetProductDetails}
                handleAddtoCart={handleAddtoCart}
              />
            </div>
          ))}
        </div>
        
        {/* Mobile View All Button */}
        <div className="mt-2 text-center sm:hidden">
          <Button onClick={onViewAll} variant="outline" className="w-full text-[#0a1128] border-slate-300">
            View All {title}
          </Button>
        </div>
      </div>
    </section>
  );
}

export default ShoppingHome;
