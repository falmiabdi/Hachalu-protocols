const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.resolve(__dirname, ".env") });
const express = require("express");
const mongoose = require("mongoose");
const cookieParser = require("cookie-parser");
const cors = require("cors");

/* ── Existing Routes (unchanged) ──────────────────────────── */
const authRouter = require("./routes/auth/auth-routes");
const adminProductsRouter = require("./routes/admin/products-routes");
const adminOrderRouter = require("./routes/admin/order-routes");
const shopProductsRouter = require("./routes/shop/products-routes");
const shopCartRouter = require("./routes/shop/cart-routes");
const shopAddressRouter = require("./routes/shop/address-routes");
const shopOrderRouter = require("./routes/shop/order-routes");
const shopSearchRouter = require("./routes/shop/search-routes");
const shopReviewRouter = require("./routes/shop/review-routes");
const commonFeatureRouter = require("./routes/common/feature-routes");
/* ── New Multi-Vendor Routes ──────────────────────────────── */
const sellerRouter = require("./routes/seller/seller-routes");
const superadminRouter = require("./routes/superadmin/superadmin-routes");
const deliveryRouter = require("./routes/delivery/delivery-routes");
const { syncShopIndexes } = require("./helpers/sync-shop-indexes");

/* ── Database Connection ──────────────────────────────────── */
const mongoUri = process.env.MONGO_URI;
if (!mongoUri) {
  throw new Error("MONGO_URI must be set in the environment variables");
}

/* ── Express App Setup ────────────────────────────────────── */
const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: (origin, callback) => {
      const allowedPatterns = [
        /^http:\/\/localhost/,
        /^http:\/\/127\.0\.0\.1/,
        /\.vercel\.app$/,
      ];
      if (
        !origin ||
        allowedPatterns.some((pattern) => pattern.test(origin))
      ) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    methods: ["GET", "POST", "DELETE", "PUT"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "Cache-Control",
      "Expires",
      "Pragma",
    ],
    credentials: true,
  })
);

app.use(cookieParser());
app.use(express.json());

/* ── Auth ─────────────────────────────────────────────────── */
app.use("/api/auth", authRouter);

/* ── Admin (existing) ─────────────────────────────────────── */
app.use("/api/admin/products", adminProductsRouter);
app.use("/api/admin/orders", adminOrderRouter);
app.use("/api/admin", require("./routes/admin/admin-shop-routes"));

/* ── Buyer Shop (existing) ────────────────────────────────── */
app.use("/api/shop/products", shopProductsRouter);
app.use("/api/shop/cart", shopCartRouter);
app.use("/api/shop/address", shopAddressRouter);
app.use("/api/shop/order", shopOrderRouter);
app.use("/api/shop/search", shopSearchRouter);
app.use("/api/shop/review", shopReviewRouter);

/* ── Common ───────────────────────────────────────────────── */
app.use("/api/common/feature", commonFeatureRouter);

/* ── Multi-Vendor: Seller ─────────────────────────────────── */
// Protected by authMiddleware + requireRole('seller')
// All seller endpoints live under /api/seller/*
app.use("/api/seller", sellerRouter);

/* ── Multi-Vendor: SuperAdmin ─────────────────────────────── */
// Protected by authMiddleware + requireRole(['superadmin'])
// All superadmin endpoints live under /api/superadmin/*
app.use("/api/superadmin", superadminRouter);

/* ── Multi-Vendor: Delivery Agent ─────────────────────────── */
// Protected by authMiddleware + requireRole('delivery_agent')
// All delivery endpoints live under /api/delivery/*
app.use("/api/delivery", deliveryRouter);

mongoose
  .connect(mongoUri)
  .then(async () => {
    console.log("MongoDB connected");
    if (!process.env.GEMINI_API_KEY) {
      console.warn("[WARN] GEMINI_API_KEY not set - using offline contract templates");
    }
    try {
      await syncShopIndexes();
    } catch (err) {
      console.error("[syncShopIndexes]", err.message);
    }

    app.listen(PORT, () =>
      console.log(`Server is now running on port ${PORT}`)
    );
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  });
