import { Fragment, useEffect, useState, useRef } from "react";
import { ArrowRight, MessageCircle, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAllFilteredProducts, fetchProductDetails } from "@/store/shop/products-slice";
import ShoppingProductTile from "@/components/shopping-view/product-tile";
import { useNavigate } from "react-router-dom";
import { addToCart, fetchCartItems } from "@/store/shop/cart-slice";
import { useToast } from "@/components/ui/use-toast";
import ProductDetailsDialog from "@/components/shopping-view/product-details";
import { getFeatureImages } from "@/store/common-slice";
import AuthPromptDialog from "@/components/common/auth-prompt-dialog";
import { Button } from "@/components/ui/button";

import suit2 from "@/assets/suit (2).png";
import suit3 from "@/assets/suit (3).png";
import suit4 from "@/assets/suit (4).png";
import suit5 from "@/assets/suit (5).png";
import suit6 from "@/assets/suit (6).png";

// ─── Hero Videos (Cloudinary) ──────────────────────────────────────────────
const HERO_VIDEO_LEFT  = "https://res.cloudinary.com/drdkujv3t/video/upload/v1784206920/hachalu-hero/hachalu-hero-suit-shop.mp4";
const HERO_VIDEO_RIGHT = "https://res.cloudinary.com/drdkujv3t/video/upload/v1784206922/hachalu-hero/hachalu-hero-lifestyle.mp4";

const TICKER_ITEMS = [
  "✦ Free Delivery on Orders above ETB 5,000",
  "✦ Custom Tailoring Available",
  "✦ 30-Day Returns",
  "✦ Graduation Packages from ETB 9,800",
];

const TALL_CATEGORIES = [
  { id: "mens_suits",         label: "Men's Suits", tag: "Premium",  tagColor: "#f59e0b", img: suit2 },
  { id: "mens_suits",         label: "Tuxedos",     tag: "Formal",   tagColor: "#7ba8ff", img: suit5 },
  { id: "traditional_formal", label: "Graduation",  tag: "Ceremony", tagColor: "#f0d080", img: suit3 },
];

const SMALL_CATEGORIES = [
  { id: "womens_suits",    label: "Coloured Suits", tag: "Fresh", tagColor: "#6dcea0", img: suit4 },
  { id: "suit_accessories",label: "Emerald Formal", tag: "Luxe",  tagColor: "#5ec48a", img: suit6 },
];

const STATS = [
  { val: "500+", lbl: "Suit Styles" },
  { val: "12k+", lbl: "Happy Clients" },
  { val: "4.9★", lbl: "Avg. Rating" },
];

const TRUST = [
  { label: "Free Delivery",   sub: "Orders above ETB 5,000", Icon: Truck         },
  { label: "Secure Checkout", sub: "SSL encrypted payments",  Icon: ShieldCheck   },
  { label: "30-Day Returns",  sub: "Hassle-free policy",      Icon: RotateCcw     },
  { label: "Expert Styling",  sub: "Free consultation",       Icon: MessageCircle },
];

// ─── Main Component ────────────────────────────────────────────────────────────

function ShoppingHome() {
  const videoRef = useRef(null);
  const { productList, productDetails } = useSelector((state) => state.shopProducts);
  const [openDetailsDialog, setOpenDetailsDialog] = useState(false);
  const [openAuthPrompt, setOpenAuthPrompt] = useState(false);
  const [authPromptMessage, setAuthPromptMessage] = useState("");
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { toast } = useToast();

  function handleNavigateToListingPage(categoryId) {
    sessionStorage.removeItem("filters");
    sessionStorage.setItem("filters", JSON.stringify({ category: [categoryId] }));
    navigate("/shop/listing");
  }

  function handleGetProductDetails(id) {
    if (!user) {
      setAuthPromptMessage(
        "Please log in or register to view full suit specifications, sizing guides, and reviews."
      );
      setOpenAuthPrompt(true);
      return;
    }
    dispatch(fetchProductDetails(id));
  }

  function handleAddtoCart(id) {
    if (!user) {
      setAuthPromptMessage(
        "Please log in or register to customize your size, color, add items to your cart, and place your order."
      );
      setOpenAuthPrompt(true);
      return;
    }
    dispatch(addToCart({ userId: user?.id, productId: id, quantity: 1 })).then((data) => {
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
    dispatch(fetchAllFilteredProducts({ filterParams: {}, sortParams: "price-lowtohigh" }));
    dispatch(getFeatureImages());
  }, [dispatch]);

  const smartestSuits       = productList?.slice(0, 5)   || [];
  const luxuryFormal        = productList?.slice(5, 10)  || [];
  const stunningAccessories = productList?.slice(10, 15) || [];
  return (
    <div className="flex flex-col min-h-screen bg-[#0f172a]">

      {/* ═══════════════════════════════════════
          1. HERO — Cinematic Split-Screen Videos
      ═══════════════════════════════════════ */}
      <section className="relative min-h-[600px] lg:min-h-[750px] overflow-hidden">
        {/* Background: two videos side-by-side */}
        <div className="absolute inset-0 grid grid-cols-1 lg:grid-cols-2">
          {/* Left video: Suit shop experience */}
          <div className="relative overflow-hidden group">
            <video
              ref={videoRef}
              autoPlay
              muted
              loop
              playsInline
              className="h-full w-full object-cover transition-transform duration-[12s] ease-out group-hover:scale-105"
              poster={suit2}
            >
              <source src={HERO_VIDEO_LEFT} type="video/mp4" />
            </video>
            {/* Cinematic overlay */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0f172a]/70 via-[#0f172a]/10 to-[#0f172a]/30" />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent to-[#0f172a]/20" />
            {/* Label */}
            <div className="absolute bottom-6 left-6 flex items-center gap-2">
              <span className="h-px w-8 bg-[#f59e0b]" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/60">The Craft</span>
            </div>
          </div>

          {/* Right video: Lifestyle & success */}
          <div className="relative overflow-hidden group">
            <video
              autoPlay
              muted
              loop
              playsInline
              className="h-full w-full object-cover transition-transform duration-[12s] ease-out group-hover:scale-105 delay-1000"
              poster={suit3}
            >
              <source src={HERO_VIDEO_RIGHT} type="video/mp4" />
            </video>
            {/* Cinematic overlay */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0f172a]/70 via-[#0f172a]/10 to-[#0f172a]/30" />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-l from-transparent to-[#0f172a]/20" />
            {/* Label */}
            <div className="absolute bottom-6 right-6 flex items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/60">The Story</span>
              <span className="h-px w-8 bg-[#f59e0b]" />
            </div>
          </div>
        </div>

        {/* Center divider line */}
        <div className="hidden lg:block absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-px bg-gradient-to-b from-[#f59e0b]/0 via-[#f59e0b]/40 to-[#f59e0b]/0 z-10" />

        {/* Center overlay: headline + CTAs — hidden on mobile */}
        <div className="hidden lg:flex relative z-20 flex-col items-center justify-center min-h-[750px] px-6 text-center">
          <div className="rounded-2xl bg-[#0f172a]/60 backdrop-blur-xl border border-white/10 px-14 py-14 max-w-xl shadow-2xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#f59e0b]/30 bg-[#f59e0b]/10 px-4 py-1.5">
              <span className="animate-pulse-dot h-2 w-2 rounded-full bg-[#f59e0b]" />
              <span className="text-xs font-semibold uppercase tracking-widest text-[#f59e0b]">
                New Collection 2026
              </span>
            </div>

            <h1 className="font-playfair mb-5 font-black leading-none tracking-tight text-white"
                style={{ fontSize: "clamp(36px, 5vw, 64px)" }}>
              Dress<br />
              <span className="italic text-[#f59e0b]">Your Best</span><br />
              Moment.
            </h1>

            <p className="mb-8 mx-auto max-w-xs text-sm font-light leading-relaxed text-white/50">
              Premium graduation &amp; formal suits crafted for the most important days of your life.
            </p>

            <div className="mb-8 flex flex-wrap justify-center gap-4">
              <button
                onClick={() => handleNavigateToListingPage("mens_suits")}
                className="flex items-center gap-2.5 rounded bg-gradient-to-r from-[#f59e0b] to-[#f0d080] px-8 py-3.5 text-sm font-bold uppercase tracking-widest text-[#0f172a] transition-all hover:brightness-110 hover:shadow-lg hover:shadow-[#f59e0b]/20 active:scale-95"
              >
                Shop Now <ArrowRight className="h-4 w-4" />
              </button>
              <button
                onClick={() => handleNavigateToListingPage("mens_suits")}
                className="rounded border border-white/20 px-7 py-3.5 text-sm font-semibold tracking-wide text-white/80 transition-all hover:bg-white/10 active:scale-95 backdrop-blur-sm"
              >
                View Lookbook
              </button>
            </div>

            <div className="flex items-center justify-center">
              {STATS.map((s, i) => (
                <Fragment key={i}>
                  {i > 0 && <div className="mx-6 h-10 w-px bg-white/10" />}
                  <div>
                    <div className="font-playfair text-2xl font-bold text-[#f59e0b]">{s.val}</div>
                    <div className="mt-0.5 text-[10px] uppercase tracking-widest text-white/35">{s.lbl}</div>
                  </div>
                </Fragment>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
          2. TICKER STRIP — scrolling marquee
      ═══════════════════════════════════════ */}
      <div className="overflow-hidden bg-[#f59e0b] py-3">
        <div className="animate-ticker">
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, i) => (
            <span key={i} className="px-10 text-xs font-bold uppercase tracking-widest text-[#0f172a]">
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* ═══════════════════════════════════════
          3. CATEGORY GRID — image-backed cards
      ═══════════════════════════════════════ */}
      <section className="bg-[#0f172a] px-4 py-16 md:px-16">
        <div className="mb-10 flex items-end justify-between">
          <div>
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#f59e0b]">
              Browse by Style
            </p>
            <h2 className="font-playfair text-4xl font-bold leading-tight text-white">
              Shop The Collection
            </h2>
          </div>
          <button
            onClick={() => handleNavigateToListingPage("mens_suits")}
            className="hidden items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/45 transition-colors hover:text-white/70 md:flex"
          >
            View All <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {/* Three tall category cards */}
          {TALL_CATEGORIES.map((cat) => (
            <div
              key={cat.label}
              onClick={() => handleNavigateToListingPage(cat.id)}
              className="group relative h-64 cursor-pointer overflow-hidden rounded-lg lg:h-80"
            >
              <img
                src={cat.img}
                alt={cat.label}
                className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0f172a]/95 via-[#0f172a]/25 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-5">
                <div
                  className="mb-1.5 text-xs font-semibold uppercase tracking-widest"
                  style={{ color: cat.tagColor }}
                >
                  {cat.tag}
                </div>
                <div className="font-playfair mb-2 text-xl font-bold text-white">{cat.label}</div>
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-white/55 transition-colors group-hover:text-white/80">
                  Shop <ArrowRight className="h-3 w-3" />
                </div>
              </div>
            </div>
          ))}

          {/* Fourth column: two stacked smaller cards */}
          <div className="flex h-64 flex-col gap-4 lg:h-80">
            {SMALL_CATEGORIES.map((cat) => (
              <div
                key={cat.label}
                onClick={() => handleNavigateToListingPage(cat.id)}
                className="group relative flex-1 cursor-pointer overflow-hidden rounded-lg"
              >
                <img
                  src={cat.img}
                  alt={cat.label}
                  className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0f172a]/90 via-[#0f172a]/15 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-4">
                  <div
                    className="mb-1 text-[10px] font-semibold uppercase tracking-widest"
                    style={{ color: cat.tagColor }}
                  >
                    {cat.tag}
                  </div>
                  <div className="font-playfair text-base font-bold text-white">{cat.label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
          4. PRODUCT ROWS (existing logic kept)
      ═══════════════════════════════════════ */}
      <div className="bg-white">
        <ProductRowSection
          title="The Smartest Suits"
          products={smartestSuits}
          handleGetProductDetails={handleGetProductDetails}
          handleAddtoCart={handleAddtoCart}
          onViewAll={() => handleNavigateToListingPage("mens_suits")}
        />
        <ProductRowSection
          title="Luxury Formal Wear"
          products={luxuryFormal}
          handleGetProductDetails={handleGetProductDetails}
          handleAddtoCart={handleAddtoCart}
          onViewAll={() => handleNavigateToListingPage("womens_suits")}
          bg="bg-slate-50"
        />
        <ProductRowSection
          title="Stunning Accessories"
          products={stunningAccessories}
          handleGetProductDetails={handleGetProductDetails}
          handleAddtoCart={handleAddtoCart}
          onViewAll={() => handleNavigateToListingPage("suit_accessories")}
        />
      </div>

      {/* ═══════════════════════════════════════
          5. TRUST STRIP
      ═══════════════════════════════════════ */}
      <div className="border-t border-white/5 bg-[#111827] px-4 py-9 md:px-16">
        <div className="mx-auto grid max-w-5xl grid-cols-2 gap-6 md:grid-cols-4">
          {TRUST.map(({ label, sub, Icon }) => (
            <div key={label} className="flex items-center gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#f59e0b]/25 bg-[#f59e0b]/10">
                <Icon className="h-5 w-5 text-[#f59e0b]" />
              </div>
              <div>
                <div className="text-sm font-semibold text-white">{label}</div>
                <div className="mt-0.5 text-xs text-white/40">{sub}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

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

// ─── Reusable Horizontal Product Row ──────────────────────────────────────────

function ProductRowSection({ title, products, handleGetProductDetails, handleAddtoCart, onViewAll, bg = "bg-white" }) {
  if (!products || products.length === 0) return null;

  return (
    <section className={`border-t border-slate-100 py-16 ${bg}`}>
      <div className="container mx-auto px-4 md:px-8">
        <div className="mb-8 flex items-end justify-between border-b border-slate-200 pb-4">
          <h2 className="text-2xl font-extrabold uppercase tracking-tight text-[#0f172a] md:text-3xl">
            {title}
          </h2>
          <Button
            onClick={onViewAll}
            variant="ghost"
            className="hidden text-sm font-bold text-orange-600 hover:bg-orange-50 hover:text-orange-700 sm:flex"
          >
            View All <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>

        <div className="flex snap-x gap-6 overflow-x-auto pb-8 pt-2 scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent">
          {products.map((productItem) => (
            <div key={productItem._id || productItem.id} className="min-w-[280px] max-w-[280px] shrink-0 snap-start">
              <ShoppingProductTile
                product={productItem}
                handleGetProductDetails={handleGetProductDetails}
                handleAddtoCart={handleAddtoCart}
              />
            </div>
          ))}
        </div>

        <div className="mt-2 text-center sm:hidden">
          <Button onClick={onViewAll} variant="outline" className="w-full border-slate-300 text-[#0f172a]">
            View All {title}
          </Button>
        </div>
      </div>
    </section>
  );
}

export default ShoppingHome;
