const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.resolve(__dirname, ".env") });
const express = require("express");
const http = require("http");
const mongoose = require("mongoose");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");
const { JWT_SECRET } = require("./controllers/auth/auth-controller");
const { setIO } = require("./helpers/socket");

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

// Shared CORS origin check — reused by Express and Socket.io
const corsOrigin = (origin, callback) => {
  const allowedPatterns = [
    /^http:\/\/localhost/,
    /^http:\/\/127\.0\.0\.1/,
    /\.vercel\.app$/,
    /\.onrender\.com$/,
  ];
  if (!origin || allowedPatterns.some((pattern) => pattern.test(origin))) {
    callback(null, true);
  } else {
    callback(new Error("Not allowed by CORS"));
  }
};

app.use(
  cors({
    origin: corsOrigin,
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
// Raised from the 100kb default so base64 data-URL payloads (legacy doc/badge
// uploads) don't 413. Prefer the multipart /api/auth/upload route for images.
app.use(express.json({ limit: "25mb" }));
app.use(express.urlencoded({ limit: "25mb", extended: true }));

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
app.use("/api/shop/wishlist", require("./routes/shop/wishlist-routes"));
app.use("/api/shop/feedback", require("./routes/shop/feedback-routes"));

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

/* ── Real-time Chat ───────────────────────────────────────── */
// REST history under /api/chat/*, live delivery via Socket.io
app.use("/api/chat", require("./routes/chat/chat-routes"));

/* ── HTTP + Socket.io Server ──────────────────────────────── */
const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: corsOrigin,
    methods: ["GET", "POST"],
    credentials: true,
  },
});

// Authenticate every socket using the same JWT cookie as the REST API.
io.use((socket, next) => {
  try {
    const rawCookie = socket.handshake.headers.cookie || "";
    const match = rawCookie.match(/(?:^|;\s*)token=([^;]+)/);
    const token = match ? decodeURIComponent(match[1]) : null;
    if (!token) return next(new Error("Unauthorized"));
    socket.user = jwt.verify(token, JWT_SECRET); // { id, userName, role, ... }
    next();
  } catch (e) {
    next(new Error("Unauthorized"));
  }
});

io.on("connection", (socket) => {
  // Personal room for unread pings / cross-page notifications
  socket.join(`user:${socket.user.id}`);

  socket.on("conversation:join", (conversationId) => {
    if (conversationId) socket.join(`conv:${conversationId}`);
  });
  socket.on("conversation:leave", (conversationId) => {
    if (conversationId) socket.leave(`conv:${conversationId}`);
  });

  // Typing indicator — relay to others in the room (not the sender).
  socket.on("typing", ({ conversationId, isTyping }) => {
    if (!conversationId) return;
    socket.to(`conv:${conversationId}`).emit("typing", {
      conversationId,
      userId: socket.user.id,
      userName: socket.user.userName,
      isTyping: !!isTyping,
    });
  });
});

setIO(io);

mongoose
  .connect(mongoUri)
  .then(async () => {
    // Log WHICH database this process is bound to. If a seller is registered
    // by one server instance but login is served by another pointed at a
    // different DB (e.g. localhost vs Atlas), accounts appear "missing" right
    // after creation. Printing host + db name makes such mismatches obvious.
    const { host, port, name } = mongoose.connection;
    console.log(`MongoDB connected → db="${name}" host="${host}${port ? ":" + port : ""}"`);
    if (process.env.GEMINI_ENABLED === "true" && !process.env.GEMINI_API_KEY) {
      console.warn("[WARN] GEMINI_API_KEY not set - using offline contract templates");
    }
    try {
      await syncShopIndexes();
    } catch (err) {
      console.error("[syncShopIndexes]", err.message);
    }

    httpServer.listen(PORT, () =>
      console.log(`Server (HTTP + Socket.io) is now running on port ${PORT}`)
    );
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  });
