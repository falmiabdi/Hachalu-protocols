import { Button } from "@/components/ui/button";
import bannerOne from "../../assets/banner-1.webp";
import bannerTwo from "../../assets/banner-2.webp";
import bannerThree from "../../assets/banner-3.webp";
import {
  Airplay,
  BabyIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloudLightning,
  Heater,
  Images,
  Shirt,
  ShirtIcon,
  ShoppingBasket,
  UmbrellaIcon,
  WashingMachine,
  WatchIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchAllFilteredProducts,
  fetchProductDetails,
} from "@/store/shop/products-slice";
import ShoppingProductTile from "@/components/shopping-view/product-tile";
import { useNavigate } from "react-router-dom";
import { addToCart, fetchCartItems } from "@/store/shop/cart-slice";
import { useToast } from "@/components/ui/use-toast";
import ProductDetailsDialog from "@/components/shopping-view/product-details";
import { getFeatureImages } from "@/store/common-slice";

const categoriesWithIcon = [
  { id: "men", label: "Men", icon: ShirtIcon },
  { id: "women", label: "Women", icon: CloudLightning },
  { id: "kids", label: "Kids", icon: BabyIcon },
  { id: "accessories", label: "Accessories", icon: WatchIcon },
  { id: "footwear", label: "Footwear", icon: UmbrellaIcon },
];

import { categoryHierarchy } from "@/config";
import { useLanguage } from "@/context/LanguageContext";

const brandsWithIcon = [
  { id: "nike", label: "Nike", icon: Shirt },
  { id: "adidas", label: "Adidas", icon: WashingMachine },
  { id: "puma", label: "Puma", icon: ShoppingBasket },
  { id: "levi", label: "Levi's", icon: Airplay },
  { id: "zara", label: "Zara", icon: Images },
  { id: "h&m", label: "H&M", icon: Heater },
];
function ShoppingHome() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const { lang } = useLanguage();
  const [activeParent, setActiveParent] = useState("fashion");
  const { productList, productDetails } = useSelector(
    (state) => state.shopProducts
  );
  const { featureImageList } = useSelector((state) => state.commonFeature);

  const [openDetailsDialog, setOpenDetailsDialog] = useState(false);

  const { user } = useSelector((state) => state.auth);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { toast } = useToast();

  function handleNavigateToListingPage(getCurrentItem, section) {
    sessionStorage.removeItem("filters");
    const currentFilter = {
      [section]: [getCurrentItem.id],
    };

    sessionStorage.setItem("filters", JSON.stringify(currentFilter));
    navigate(`/shop/listing`);
  }

  function handleGetProductDetails(getCurrentProductId) {
    dispatch(fetchProductDetails(getCurrentProductId));
  }

  function handleAddtoCart(getCurrentProductId) {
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

  useEffect(() => {
    if (productDetails !== null) setOpenDetailsDialog(true);
  }, [productDetails]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prevSlide) => (prevSlide + 1) % featureImageList.length);
    }, 15000);

    return () => clearInterval(timer);
  }, [featureImageList]);

  useEffect(() => {
    dispatch(
      fetchAllFilteredProducts({
        filterParams: {},
        sortParams: "price-lowtohigh",
      })
    );
  }, [dispatch]);

  console.log(productList, "productList");

  useEffect(() => {
    dispatch(getFeatureImages());
  }, [dispatch]);

  // Find active parent category object
  const activeParentCategoryObj = categoryHierarchy.find(cat => cat.id === activeParent) || categoryHierarchy[0];

  return (
    <div className="flex flex-col min-h-screen bg-slate-50/50">
      <div className="relative w-full h-[600px] overflow-hidden">
        {featureImageList && featureImageList.length > 0
          ? featureImageList.map((slide, index) => (
              <img
                src={slide?.image}
                key={index}
                className={`${
                  index === currentSlide ? "opacity-100" : "opacity-0"
                } absolute top-0 left-0 w-full h-full object-cover transition-opacity duration-1000`}
              />
            ))
          : null}
        <Button
          variant="outline"
          size="icon"
          onClick={() =>
            setCurrentSlide(
              (prevSlide) =>
                (prevSlide - 1 + featureImageList.length) %
                featureImageList.length
            )
          }
          className="absolute top-1/2 left-4 transform -translate-y-1/2 bg-white/80"
        >
          <ChevronLeftIcon className="w-4 h-4" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          onClick={() =>
            setCurrentSlide(
              (prevSlide) => (prevSlide + 1) % featureImageList.length
            )
          }
          className="absolute top-1/2 right-4 transform -translate-y-1/2 bg-white/80"
        >
          <ChevronRightIcon className="w-4 h-4" />
        </Button>
      </div>

      {/* Alibaba Style Categories Section */}
      <section className="py-12 bg-white border-y border-slate-100">
        <div className="container mx-auto px-4">
          <h2 className="text-2xl md:text-3xl font-extrabold text-slate-800 mb-8 tracking-tight">
            Ethiopia's Suit & Tailoring Categories
          </h2>
          <div className="flex flex-col lg:flex-row border border-slate-100 rounded-3xl overflow-hidden shadow-sm bg-white min-h-[480px]">
            {/* Left sidebar: Main categories */}
            <div className="w-full lg:w-72 bg-slate-50 p-4 lg:border-r border-slate-100">
              <div className="flex flex-row lg:flex-col gap-1 overflow-x-auto lg:overflow-x-visible pb-2 lg:pb-0 scrollbar-none">
                {categoryHierarchy.map((parentCat) => {
                  const isActive = activeParent === parentCat.id;
                  const labelText = parentCat.label[lang] || parentCat.label.en;
                  return (
                    <button
                      key={parentCat.id}
                      onClick={() => setActiveParent(parentCat.id)}
                      className={`whitespace-nowrap text-left px-4 py-3.5 rounded-2xl text-sm font-semibold transition-all duration-300 flex items-center justify-between group ${
                        isActive
                          ? "bg-white text-orange-600 shadow-sm border border-slate-100 font-bold"
                          : "text-slate-600 hover:bg-slate-100/70 hover:text-slate-900"
                      }`}
                    >
                      <span>{labelText}</span>
                      <span className={`w-1.5 h-1.5 rounded-full bg-orange-500 transition-opacity ${isActive ? "opacity-100" : "opacity-0 group-hover:opacity-40"}`} />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right content: Horizontal/Grid of Circular Subcategories */}
            <div className="flex-1 p-6 md:p-8 bg-white">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6 md:gap-8">
                {activeParentCategoryObj?.subcategories.map((subCat) => {
                  const subLabelText = subCat.label[lang] || subCat.label.en;
                  // Generate an elegant, vibrant colored gradient background circle as fallback image / brand placeholder
                  const initials = subLabelText.substring(0, 2).toUpperCase();
                  const gradientSeeds = [
                    "from-orange-400 to-amber-500",
                    "from-blue-400 to-indigo-500",
                    "from-emerald-400 to-teal-500",
                    "from-rose-400 to-pink-500",
                    "from-purple-400 to-violet-500",
                  ];
                  const seedIndex = subCat.id.charCodeAt(0) % gradientSeeds.length;
                  const gradient = gradientSeeds[seedIndex];

                  return (
                    <div
                      key={subCat.id}
                      onClick={() => handleNavigateToListingPage(subCat, "category")}
                      className="flex flex-col items-center cursor-pointer group text-center"
                    >
                      <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden shadow-sm border border-slate-100 transition-transform duration-500 group-hover:scale-108 group-hover:shadow-md flex items-center justify-center bg-slate-50 mb-3.5">
                        {/* Fallback elegant circular placeholder */}
                        <div className={`w-full h-full bg-gradient-to-tr ${gradient} flex items-center justify-center text-white font-extrabold text-lg sm:text-xl tracking-wider opacity-90 group-hover:opacity-100 transition-opacity`}>
                          {initials}
                        </div>
                      </div>
                      <span className="text-xs sm:text-sm font-bold text-slate-700 group-hover:text-orange-600 transition-colors leading-tight px-1 max-w-[120px]">
                        {subLabelText}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-12 bg-gray-50">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight text-center mb-8">Top Local & International Suit Tailors</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {filterOptions.brand.slice(0, 5).map((brandItem) => (
              <Card
                key={brandItem.id}
                onClick={() => handleNavigateToListingPage(brandItem, "brand")}
                className="cursor-pointer hover:shadow-lg transition-shadow border-slate-200 bg-white"
              >
                <CardContent className="flex flex-col items-center justify-center p-6 h-full">
                  <ShirtIcon className="w-10 h-10 mb-3 text-orange-500" />
                  <span className="font-extrabold text-sm text-slate-700 text-center">{brandItem.label}</span>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-12">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight text-center mb-8">
            Featured Graduation Suits
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {productList && productList.length > 0
              ? productList.map((productItem) => (
                  <ShoppingProductTile
                    key={productItem._id || productItem.id}
                    handleGetProductDetails={handleGetProductDetails}
                    product={productItem}
                    handleAddtoCart={handleAddtoCart}
                  />
                ))
              : null}
          </div>
        </div>
      </section>
      <ProductDetailsDialog
        open={openDetailsDialog}
        setOpen={setOpenDetailsDialog}
        productDetails={productDetails}
      />
    </div>
  );
}

export default ShoppingHome;
