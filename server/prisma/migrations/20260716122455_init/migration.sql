-- CreateTable
CREATE TABLE "User" (
    "id" SERIAL NOT NULL,
    "userName" VARCHAR(100) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "password" VARCHAR(255) NOT NULL,
    "role" VARCHAR(20) NOT NULL DEFAULT 'user',
    "requiresPasswordChange" BOOLEAN NOT NULL DEFAULT false,
    "isBanned" BOOLEAN NOT NULL DEFAULT false,
    "approvalStatus" VARCHAR(10) NOT NULL DEFAULT 'approved',
    "approvalReviewedById" INTEGER,
    "approvalReviewedAt" TIMESTAMP(3),
    "approvalRejectionReason" VARCHAR(500) NOT NULL DEFAULT '',
    "profilePhoto" VARCHAR(1000) NOT NULL DEFAULT '',
    "profileBanner" VARCHAR(1000) NOT NULL DEFAULT '',
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "twoFactorCode" VARCHAR(255),
    "twoFactorExpires" TIMESTAMP(3),
    "resetToken" VARCHAR(255),
    "resetTokenExpires" TIMESTAMP(3),
    "resetAttempts" INTEGER NOT NULL DEFAULT 0,
    "language" VARCHAR(5) NOT NULL DEFAULT 'en',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SellerProfile" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "businessName" VARCHAR(200),
    "phone" VARCHAR(30),
    "sellerCategory" VARCHAR(50),
    "logo" VARCHAR(1000) NOT NULL DEFAULT '',
    "profileImage" VARCHAR(1000) NOT NULL DEFAULT '',
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "rating" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalRatings" INTEGER NOT NULL DEFAULT 0,
    "joinedDate" TIMESTAMP(3),
    "badgeTier" VARCHAR(10) NOT NULL DEFAULT 'none',
    "badgeTierAwardedAt" TIMESTAMP(3),
    "servicesSold" INTEGER NOT NULL DEFAULT 0,
    "reviewsReceived" INTEGER NOT NULL DEFAULT 0,
    "avgRating" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "materialsPurchased" INTEGER NOT NULL DEFAULT 0,
    "country" VARCHAR(50) NOT NULL DEFAULT 'Ethiopia',
    "region" VARCHAR(100),
    "city" VARCHAR(100),
    "subCity" VARCHAR(100),
    "kebele" VARCHAR(100),
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,

    CONSTRAINT "SellerProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeliveryProfile" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "vehicleType" VARCHAR(20),
    "vehiclePlate" VARCHAR(30),
    "licenseNumber" VARCHAR(50),
    "licenseDocumentUrl" VARCHAR(1000),
    "insuranceDocumentUrl" VARCHAR(1000),
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    "rating" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "completedJobs" INTEGER NOT NULL DEFAULT 0,
    "monthlyEarnings" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "confirmedDeliveries" INTEGER NOT NULL DEFAULT 0,
    "disputedDeliveries" INTEGER NOT NULL DEFAULT 0,
    "successRate" DOUBLE PRECISION NOT NULL DEFAULT 0,

    CONSTRAINT "DeliveryProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeliveryServiceArea" (
    "id" SERIAL NOT NULL,
    "deliveryProfileId" INTEGER NOT NULL,
    "city" VARCHAR(100) NOT NULL,

    CONSTRAINT "DeliveryServiceArea_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeliveryVerificationBadge" (
    "id" SERIAL NOT NULL,
    "deliveryProfileId" INTEGER NOT NULL,
    "badgeType" VARCHAR(20) NOT NULL,
    "status" VARCHAR(10) NOT NULL DEFAULT 'pending',
    "documentUrl" VARCHAR(1000),
    "approvedById" INTEGER,
    "approvedAt" TIMESTAMP(3),

    CONSTRAINT "DeliveryVerificationBadge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeliveryJobOutcome" (
    "id" SERIAL NOT NULL,
    "deliveryProfileId" INTEGER NOT NULL,
    "jobId" INTEGER NOT NULL,
    "outcome" VARCHAR(15) NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DeliveryJobOutcome_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserWishlist" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "productId" INTEGER NOT NULL,

    CONSTRAINT "UserWishlist_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Shop" (
    "id" SERIAL NOT NULL,
    "sellerId" INTEGER NOT NULL,
    "shopName" VARCHAR(200) NOT NULL,
    "logo" VARCHAR(1000) NOT NULL DEFAULT '',
    "banner" VARCHAR(1000) NOT NULL DEFAULT '',
    "phone" VARCHAR(30),
    "description" VARCHAR(2000),
    "commercialLicense" VARCHAR(200) NOT NULL DEFAULT '',
    "tinNumber" VARCHAR(100) NOT NULL DEFAULT '',
    "status" VARCHAR(15) NOT NULL DEFAULT 'active',
    "verificationStatus" VARCHAR(15) NOT NULL DEFAULT 'pending',
    "rejectionReason" VARCHAR(500) NOT NULL DEFAULT '',
    "profileSubmittedDate" TIMESTAMP(3),
    "verificationApprovedDate" TIMESTAMP(3),
    "verifiedById" INTEGER,
    "country" VARCHAR(50) NOT NULL DEFAULT 'Ethiopia',
    "region" VARCHAR(100),
    "city" VARCHAR(100),
    "subCity" VARCHAR(100),
    "kebele" VARCHAR(100),
    "address" VARCHAR(500),
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "telegram" VARCHAR(200),
    "whatsapp" VARCHAR(200),
    "facebook" VARCHAR(200),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Shop_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Product" (
    "id" SERIAL NOT NULL,
    "image" VARCHAR(1000),
    "title" VARCHAR(300) NOT NULL,
    "description" VARCHAR(5000),
    "category" VARCHAR(100),
    "brand" VARCHAR(100),
    "price" DOUBLE PRECISION NOT NULL,
    "salePrice" DOUBLE PRECISION,
    "totalStock" INTEGER NOT NULL DEFAULT 0,
    "stockStatus" VARCHAR(15) NOT NULL DEFAULT 'in_stock',
    "averageReview" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "shopId" INTEGER,
    "deliveryAvailable" BOOLEAN NOT NULL DEFAULT true,
    "deliveryEstimatedDays" INTEGER NOT NULL DEFAULT 3,
    "deliveryFee" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "pickupAvailable" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cart" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Cart_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CartItem" (
    "id" SERIAL NOT NULL,
    "cartId" INTEGER NOT NULL,
    "productId" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,

    CONSTRAINT "CartItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Order" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "cartId" VARCHAR(50),
    "orderStatus" VARCHAR(20) NOT NULL DEFAULT 'pending',
    "paymentMethod" VARCHAR(20),
    "paymentStatus" VARCHAR(10) NOT NULL DEFAULT 'pending',
    "paymentId" VARCHAR(200),
    "payerId" VARCHAR(200),
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "platformFeePercent" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "platformCommission" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "sellerNetTotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "escrowStatus" VARCHAR(10) NOT NULL DEFAULT 'held',
    "payoutDate" TIMESTAMP(3),
    "disputeStatus" VARCHAR(10) NOT NULL DEFAULT 'none',
    "disputeReason" VARCHAR(500) NOT NULL DEFAULT '',
    "adminOverrideById" INTEGER,
    "adminOverrideAction" VARCHAR(30) NOT NULL DEFAULT '',
    "adminOverrideReason" VARCHAR(500) NOT NULL DEFAULT '',
    "adminOverrideAt" TIMESTAMP(3),
    "closedAt" TIMESTAMP(3),
    "orderDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "orderUpdateDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderAddress" (
    "id" SERIAL NOT NULL,
    "orderId" INTEGER NOT NULL,
    "addressId" VARCHAR(50),
    "address" VARCHAR(500),
    "city" VARCHAR(100),
    "pincode" VARCHAR(20),
    "phone" VARCHAR(30),
    "notes" VARCHAR(500),

    CONSTRAINT "OrderAddress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderCartItem" (
    "id" SERIAL NOT NULL,
    "orderId" INTEGER NOT NULL,
    "productId" VARCHAR(50),
    "title" VARCHAR(300),
    "image" VARCHAR(1000),
    "price" DOUBLE PRECISION,
    "quantity" INTEGER,

    CONSTRAINT "OrderCartItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubOrder" (
    "id" SERIAL NOT NULL,
    "orderId" INTEGER NOT NULL,
    "shopId" INTEGER,
    "shopName" VARCHAR(200),
    "subTotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "deliveryFee" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "commission" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "netPayout" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" VARCHAR(30) NOT NULL DEFAULT 'pending',
    "deliveryAgentId" INTEGER,
    "disputeStatus" VARCHAR(10) NOT NULL DEFAULT 'none',
    "escrowReleasedAt" TIMESTAMP(3),
    "buyerConfirmedAt" TIMESTAMP(3),
    "buyerSignature" VARCHAR(200) NOT NULL DEFAULT '',
    "buyerAgreed" BOOLEAN NOT NULL DEFAULT false,
    "buyerNote" VARCHAR(500) NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SubOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubOrderItem" (
    "id" SERIAL NOT NULL,
    "subOrderId" INTEGER NOT NULL,
    "productId" VARCHAR(50) NOT NULL,
    "title" VARCHAR(300),
    "image" VARCHAR(1000),
    "price" DOUBLE PRECISION,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "sellerId" VARCHAR(50),

    CONSTRAINT "SubOrderItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubOrderTracking" (
    "id" SERIAL NOT NULL,
    "subOrderId" INTEGER NOT NULL,
    "trackingId" VARCHAR(100),
    "currentLocation" VARCHAR(300),
    "estimatedArrival" TIMESTAMP(3),

    CONSTRAINT "SubOrderTracking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrackingStatusEntry" (
    "id" SERIAL NOT NULL,
    "subOrderTrackingId" INTEGER NOT NULL,
    "status" VARCHAR(50),
    "location" VARCHAR(300),
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "note" VARCHAR(500),

    CONSTRAINT "TrackingStatusEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeliveryJob" (
    "id" SERIAL NOT NULL,
    "postedById" INTEGER NOT NULL,
    "posterType" VARCHAR(10) NOT NULL,
    "jobType" VARCHAR(20) NOT NULL,
    "orderId" INTEGER,
    "subOrderId" INTEGER,
    "itemTitle" VARCHAR(300) NOT NULL,
    "itemType" VARCHAR(50) NOT NULL DEFAULT 'general',
    "itemDescription" VARCHAR(2000) NOT NULL DEFAULT '',
    "distanceKm" DOUBLE PRECISION NOT NULL,
    "estimatedDays" INTEGER NOT NULL DEFAULT 1,
    "deliveryWindow" VARCHAR(100),
    "requiredVehicleType" VARCHAR(20) NOT NULL,
    "weightCapacity" DOUBLE PRECISION,
    "riskLevel" VARCHAR(10) NOT NULL DEFAULT 'low',
    "insuranceRequired" BOOLEAN NOT NULL DEFAULT false,
    "payout" DOUBLE PRECISION NOT NULL,
    "payoutMethod" VARCHAR(20) NOT NULL,
    "status" VARCHAR(30) NOT NULL DEFAULT 'posted',
    "selectedAgentId" INTEGER,
    "contractContent" TEXT NOT NULL DEFAULT '',
    "contractSignedByPoster" BOOLEAN NOT NULL DEFAULT false,
    "contractSignedByAgent" BOOLEAN NOT NULL DEFAULT false,
    "deliveryProof" VARCHAR(1000) NOT NULL DEFAULT '',
    "postedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "acceptedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "buyerConfirmedAt" TIMESTAMP(3),
    "closedAt" TIMESTAMP(3),
    "historyArchived" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DeliveryJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeliveryLocation" (
    "id" SERIAL NOT NULL,
    "deliveryJobId" INTEGER NOT NULL,
    "locationType" VARCHAR(10) NOT NULL,
    "address" VARCHAR(500),
    "city" VARCHAR(100),
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,

    CONSTRAINT "DeliveryLocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeliveryJobSnapshot" (
    "id" SERIAL NOT NULL,
    "deliveryJobId" INTEGER NOT NULL,
    "itemCount" INTEGER NOT NULL DEFAULT 0,
    "grossValue" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "buyerCity" VARCHAR(100) NOT NULL DEFAULT '',
    "buyerName" VARCHAR(200) NOT NULL DEFAULT '',

    CONSTRAINT "DeliveryJobSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeliveryJobSnapshotItem" (
    "id" SERIAL NOT NULL,
    "deliveryJobSnapshotId" INTEGER NOT NULL,
    "productId" VARCHAR(50),
    "title" VARCHAR(300),
    "image" VARCHAR(1000),
    "price" DOUBLE PRECISION,
    "quantity" INTEGER,

    CONSTRAINT "DeliveryJobSnapshotItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeliveryJobContractTerms" (
    "id" SERIAL NOT NULL,
    "deliveryJobId" INTEGER NOT NULL,
    "liability" VARCHAR(500),
    "agentLiabilityPercent" DOUBLE PRECISION,
    "customsHandling" VARCHAR(500),
    "unreachablePlan" VARCHAR(500),
    "pickupDeadline" TIMESTAMP(3),
    "deliveryDeadline" TIMESTAMP(3),

    CONSTRAINT "DeliveryJobContractTerms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeliveryJobSignatures" (
    "id" SERIAL NOT NULL,
    "deliveryJobId" INTEGER NOT NULL,
    "posterSignature" VARCHAR(500),
    "agentSignature" VARCHAR(500),
    "signedAtPoster" TIMESTAMP(3),
    "signedAtAgent" TIMESTAMP(3),

    CONSTRAINT "DeliveryJobSignatures_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeliveryJobApplicant" (
    "id" SERIAL NOT NULL,
    "deliveryJobId" INTEGER NOT NULL,
    "subOrderId" INTEGER,
    "agentId" INTEGER NOT NULL,
    "appliedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "proposedPrice" DOUBLE PRECISION,
    "proposalText" VARCHAR(1000) NOT NULL DEFAULT '',
    "agentSignature" VARCHAR(500) NOT NULL DEFAULT '',
    "message" VARCHAR(1000),
    "status" VARCHAR(15) NOT NULL DEFAULT 'applied',

    CONSTRAINT "DeliveryJobApplicant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeliveryJobTrackingLog" (
    "id" SERIAL NOT NULL,
    "deliveryJobId" INTEGER NOT NULL,
    "status" VARCHAR(30),
    "note" VARCHAR(500),
    "location" VARCHAR(300),
    "updatedBy" VARCHAR(10),
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DeliveryJobTrackingLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Conversation" (
    "id" SERIAL NOT NULL,
    "key" VARCHAR(200) NOT NULL,
    "context" VARCHAR(10) NOT NULL,
    "orderId" INTEGER,
    "subOrderId" VARCHAR(50),
    "jobId" INTEGER,
    "shopId" INTEGER,
    "title" VARCHAR(200) NOT NULL DEFAULT '',
    "lastMessage" VARCHAR(500) NOT NULL DEFAULT '',
    "lastMessageAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Conversation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConversationParticipant" (
    "id" SERIAL NOT NULL,
    "conversationId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "role" VARCHAR(20),

    CONSTRAINT "ConversationParticipant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Message" (
    "id" SERIAL NOT NULL,
    "conversationId" INTEGER NOT NULL,
    "senderId" INTEGER NOT NULL,
    "senderName" VARCHAR(200) NOT NULL DEFAULT '',
    "senderRole" VARCHAR(20) NOT NULL DEFAULT '',
    "type" VARCHAR(15) NOT NULL DEFAULT 'text',
    "text" VARCHAR(5000) NOT NULL DEFAULT '',
    "cardData" JSONB,
    "replyToId" INTEGER,
    "edited" BOOLEAN NOT NULL DEFAULT false,
    "editedAt" TIMESTAMP(3),
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "deletedAt" TIMESTAMP(3),
    "pinned" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MessageAttachment" (
    "id" SERIAL NOT NULL,
    "messageId" INTEGER NOT NULL,
    "url" VARCHAR(1000) NOT NULL,
    "name" VARCHAR(200) NOT NULL DEFAULT '',
    "mime" VARCHAR(100) NOT NULL DEFAULT '',
    "size" INTEGER NOT NULL DEFAULT 0,
    "kind" VARCHAR(10) NOT NULL DEFAULT 'file',

    CONSTRAINT "MessageAttachment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MessageReaction" (
    "id" SERIAL NOT NULL,
    "messageId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "emoji" VARCHAR(10) NOT NULL,

    CONSTRAINT "MessageReaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MessageReadBy" (
    "id" SERIAL NOT NULL,
    "messageId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,

    CONSTRAINT "MessageReadBy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MessageDeletedFor" (
    "id" SERIAL NOT NULL,
    "messageId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,

    CONSTRAINT "MessageDeletedFor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlatformConfig" (
    "id" SERIAL NOT NULL,
    "platformName" VARCHAR(200) NOT NULL DEFAULT 'Marketplace',
    "platformEmail" VARCHAR(255),
    "logoUrl" VARCHAR(1000),
    "platformFee" DOUBLE PRECISION NOT NULL DEFAULT 5,
    "deliveryFeePercent" DOUBLE PRECISION NOT NULL DEFAULT 10,
    "escrowHoldDays" INTEGER NOT NULL DEFAULT 3,
    "maintenanceMode" BOOLEAN NOT NULL DEFAULT false,
    "maintenanceMessage" VARCHAR(1000) NOT NULL DEFAULT 'We are currently undergoing maintenance. Please check back soon.',
    "supportedLanguages" TEXT[] DEFAULT ARRAY['en', 'am', 'om']::TEXT[],
    "totalCategories" INTEGER NOT NULL DEFAULT 100,
    "paypalEnabled" BOOLEAN NOT NULL DEFAULT true,
    "chapaEnabled" BOOLEAN NOT NULL DEFAULT false,
    "telebirrEnabled" BOOLEAN NOT NULL DEFAULT false,
    "codEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlatformConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PremiumPlan" (
    "id" SERIAL NOT NULL,
    "configId" INTEGER NOT NULL,
    "planName" VARCHAR(50) NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "currency" VARCHAR(10) NOT NULL DEFAULT 'ETB',
    "maxProducts" INTEGER NOT NULL DEFAULT 50,
    "featuredSlots" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "PremiumPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PremiumPlanFeature" (
    "id" SERIAL NOT NULL,
    "premiumPlanId" INTEGER NOT NULL,
    "feature" VARCHAR(200) NOT NULL,

    CONSTRAINT "PremiumPlanFeature_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PendingUser" (
    "id" SERIAL NOT NULL,
    "userName" VARCHAR(100) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "password" VARCHAR(255) NOT NULL,
    "role" VARCHAR(20) NOT NULL DEFAULT 'user',
    "language" VARCHAR(5) NOT NULL DEFAULT 'en',
    "deliveryVehicleType" VARCHAR(20),
    "deliveryLicenseNumber" VARCHAR(50),
    "deliveryIsAvailable" BOOLEAN NOT NULL DEFAULT true,
    "sellerBusinessName" VARCHAR(200),
    "sellerPhone" VARCHAR(30),
    "sellerCategory" VARCHAR(50),
    "sellerCountry" VARCHAR(50) NOT NULL DEFAULT 'Ethiopia',
    "sellerRegion" VARCHAR(100),
    "sellerCity" VARCHAR(100),
    "sellerSubCity" VARCHAR(100),
    "sellerKebele" VARCHAR(100),
    "twoFactorCode" VARCHAR(255) NOT NULL,
    "twoFactorExpires" TIMESTAMP(3) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PendingUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Feedback" (
    "id" SERIAL NOT NULL,
    "orderId" INTEGER NOT NULL,
    "subOrderId" INTEGER NOT NULL,
    "jobId" INTEGER,
    "fromUserId" INTEGER NOT NULL,
    "fromRole" VARCHAR(10) NOT NULL,
    "toUserId" INTEGER NOT NULL,
    "toRole" VARCHAR(15) NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" VARCHAR(2000) NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Feedback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductReview" (
    "id" SERIAL NOT NULL,
    "productId" INTEGER NOT NULL,
    "userId" VARCHAR(50) NOT NULL,
    "userName" VARCHAR(100) NOT NULL,
    "reviewMessage" VARCHAR(2000),
    "reviewValue" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Address" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "address" VARCHAR(500),
    "city" VARCHAR(100),
    "pincode" VARCHAR(20),
    "phone" VARCHAR(30),
    "notes" VARCHAR(500),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Address_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Feature" (
    "id" SERIAL NOT NULL,
    "image" VARCHAR(1000),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Feature_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" SERIAL NOT NULL,
    "actorId" INTEGER,
    "actorName" VARCHAR(200),
    "actorRole" VARCHAR(20),
    "action" VARCHAR(100) NOT NULL,
    "targetType" VARCHAR(50),
    "targetId" VARCHAR(50),
    "meta" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_userName_key" ON "User"("userName");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE UNIQUE INDEX "SellerProfile_userId_key" ON "SellerProfile"("userId");

-- CreateIndex
CREATE INDEX "SellerProfile_isVerified_idx" ON "SellerProfile"("isVerified");

-- CreateIndex
CREATE UNIQUE INDEX "DeliveryProfile_userId_key" ON "DeliveryProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "DeliveryServiceArea_deliveryProfileId_city_key" ON "DeliveryServiceArea"("deliveryProfileId", "city");

-- CreateIndex
CREATE INDEX "DeliveryVerificationBadge_badgeType_status_idx" ON "DeliveryVerificationBadge"("badgeType", "status");

-- CreateIndex
CREATE INDEX "DeliveryJobOutcome_deliveryProfileId_idx" ON "DeliveryJobOutcome"("deliveryProfileId");

-- CreateIndex
CREATE UNIQUE INDEX "UserWishlist_userId_productId_key" ON "UserWishlist"("userId", "productId");

-- CreateIndex
CREATE UNIQUE INDEX "Shop_sellerId_key" ON "Shop"("sellerId");

-- CreateIndex
CREATE INDEX "Shop_verificationStatus_idx" ON "Shop"("verificationStatus");

-- CreateIndex
CREATE INDEX "Shop_status_idx" ON "Shop"("status");

-- CreateIndex
CREATE INDEX "Product_category_idx" ON "Product"("category");

-- CreateIndex
CREATE INDEX "Product_shopId_idx" ON "Product"("shopId");

-- CreateIndex
CREATE INDEX "Cart_userId_idx" ON "Cart"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "CartItem_cartId_productId_key" ON "CartItem"("cartId", "productId");

-- CreateIndex
CREATE INDEX "Order_userId_idx" ON "Order"("userId");

-- CreateIndex
CREATE INDEX "Order_orderStatus_idx" ON "Order"("orderStatus");

-- CreateIndex
CREATE INDEX "Order_escrowStatus_idx" ON "Order"("escrowStatus");

-- CreateIndex
CREATE UNIQUE INDEX "OrderAddress_orderId_key" ON "OrderAddress"("orderId");

-- CreateIndex
CREATE INDEX "OrderCartItem_orderId_idx" ON "OrderCartItem"("orderId");

-- CreateIndex
CREATE INDEX "SubOrder_orderId_idx" ON "SubOrder"("orderId");

-- CreateIndex
CREATE INDEX "SubOrder_shopId_idx" ON "SubOrder"("shopId");

-- CreateIndex
CREATE INDEX "SubOrder_status_idx" ON "SubOrder"("status");

-- CreateIndex
CREATE INDEX "SubOrderItem_subOrderId_idx" ON "SubOrderItem"("subOrderId");

-- CreateIndex
CREATE UNIQUE INDEX "SubOrderTracking_subOrderId_key" ON "SubOrderTracking"("subOrderId");

-- CreateIndex
CREATE INDEX "TrackingStatusEntry_subOrderTrackingId_idx" ON "TrackingStatusEntry"("subOrderTrackingId");

-- CreateIndex
CREATE INDEX "DeliveryJob_status_requiredVehicleType_idx" ON "DeliveryJob"("status", "requiredVehicleType");

-- CreateIndex
CREATE INDEX "DeliveryJob_selectedAgentId_status_idx" ON "DeliveryJob"("selectedAgentId", "status");

-- CreateIndex
CREATE INDEX "DeliveryJob_postedById_status_idx" ON "DeliveryJob"("postedById", "status");

-- CreateIndex
CREATE UNIQUE INDEX "DeliveryLocation_deliveryJobId_locationType_key" ON "DeliveryLocation"("deliveryJobId", "locationType");

-- CreateIndex
CREATE UNIQUE INDEX "DeliveryJobSnapshot_deliveryJobId_key" ON "DeliveryJobSnapshot"("deliveryJobId");

-- CreateIndex
CREATE INDEX "DeliveryJobSnapshotItem_deliveryJobSnapshotId_idx" ON "DeliveryJobSnapshotItem"("deliveryJobSnapshotId");

-- CreateIndex
CREATE UNIQUE INDEX "DeliveryJobContractTerms_deliveryJobId_key" ON "DeliveryJobContractTerms"("deliveryJobId");

-- CreateIndex
CREATE UNIQUE INDEX "DeliveryJobSignatures_deliveryJobId_key" ON "DeliveryJobSignatures"("deliveryJobId");

-- CreateIndex
CREATE INDEX "DeliveryJobApplicant_agentId_status_idx" ON "DeliveryJobApplicant"("agentId", "status");

-- CreateIndex
CREATE INDEX "DeliveryJobTrackingLog_deliveryJobId_idx" ON "DeliveryJobTrackingLog"("deliveryJobId");

-- CreateIndex
CREATE UNIQUE INDEX "Conversation_key_key" ON "Conversation"("key");

-- CreateIndex
CREATE INDEX "Conversation_context_idx" ON "Conversation"("context");

-- CreateIndex
CREATE UNIQUE INDEX "ConversationParticipant_conversationId_userId_key" ON "ConversationParticipant"("conversationId", "userId");

-- CreateIndex
CREATE INDEX "Message_conversationId_createdAt_idx" ON "Message"("conversationId", "createdAt");

-- CreateIndex
CREATE INDEX "MessageAttachment_messageId_idx" ON "MessageAttachment"("messageId");

-- CreateIndex
CREATE UNIQUE INDEX "MessageReaction_messageId_userId_key" ON "MessageReaction"("messageId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "MessageReadBy_messageId_userId_key" ON "MessageReadBy"("messageId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "MessageDeletedFor_messageId_userId_key" ON "MessageDeletedFor"("messageId", "userId");

-- CreateIndex
CREATE INDEX "PremiumPlanFeature_premiumPlanId_idx" ON "PremiumPlanFeature"("premiumPlanId");

-- CreateIndex
CREATE UNIQUE INDEX "PendingUser_email_key" ON "PendingUser"("email");

-- CreateIndex
CREATE INDEX "PendingUser_expiresAt_idx" ON "PendingUser"("expiresAt");

-- CreateIndex
CREATE INDEX "Feedback_toUserId_toRole_idx" ON "Feedback"("toUserId", "toRole");

-- CreateIndex
CREATE UNIQUE INDEX "Feedback_orderId_fromUserId_toUserId_key" ON "Feedback"("orderId", "fromUserId", "toUserId");

-- CreateIndex
CREATE INDEX "ProductReview_productId_idx" ON "ProductReview"("productId");

-- CreateIndex
CREATE INDEX "Address_userId_idx" ON "Address"("userId");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt" DESC);

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_approvalReviewedById_fkey" FOREIGN KEY ("approvalReviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SellerProfile" ADD CONSTRAINT "SellerProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryProfile" ADD CONSTRAINT "DeliveryProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryServiceArea" ADD CONSTRAINT "DeliveryServiceArea_deliveryProfileId_fkey" FOREIGN KEY ("deliveryProfileId") REFERENCES "DeliveryProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryVerificationBadge" ADD CONSTRAINT "DeliveryVerificationBadge_deliveryProfileId_fkey" FOREIGN KEY ("deliveryProfileId") REFERENCES "DeliveryProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryVerificationBadge" ADD CONSTRAINT "DeliveryVerificationBadge_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryJobOutcome" ADD CONSTRAINT "DeliveryJobOutcome_deliveryProfileId_fkey" FOREIGN KEY ("deliveryProfileId") REFERENCES "DeliveryProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryJobOutcome" ADD CONSTRAINT "DeliveryJobOutcome_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "DeliveryJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserWishlist" ADD CONSTRAINT "UserWishlist_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserWishlist" ADD CONSTRAINT "UserWishlist_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Shop" ADD CONSTRAINT "Shop_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Shop" ADD CONSTRAINT "Shop_verifiedById_fkey" FOREIGN KEY ("verifiedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cart" ADD CONSTRAINT "Cart_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_cartId_fkey" FOREIGN KEY ("cartId") REFERENCES "Cart"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_adminOverrideById_fkey" FOREIGN KEY ("adminOverrideById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderAddress" ADD CONSTRAINT "OrderAddress_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderCartItem" ADD CONSTRAINT "OrderCartItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubOrder" ADD CONSTRAINT "SubOrder_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubOrder" ADD CONSTRAINT "SubOrder_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubOrder" ADD CONSTRAINT "SubOrder_deliveryAgentId_fkey" FOREIGN KEY ("deliveryAgentId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubOrderItem" ADD CONSTRAINT "SubOrderItem_subOrderId_fkey" FOREIGN KEY ("subOrderId") REFERENCES "SubOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubOrderTracking" ADD CONSTRAINT "SubOrderTracking_subOrderId_fkey" FOREIGN KEY ("subOrderId") REFERENCES "SubOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrackingStatusEntry" ADD CONSTRAINT "TrackingStatusEntry_subOrderTrackingId_fkey" FOREIGN KEY ("subOrderTrackingId") REFERENCES "SubOrderTracking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryJob" ADD CONSTRAINT "DeliveryJob_postedById_fkey" FOREIGN KEY ("postedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryJob" ADD CONSTRAINT "DeliveryJob_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryJob" ADD CONSTRAINT "DeliveryJob_subOrderId_fkey" FOREIGN KEY ("subOrderId") REFERENCES "SubOrder"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryJob" ADD CONSTRAINT "DeliveryJob_selectedAgentId_fkey" FOREIGN KEY ("selectedAgentId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryLocation" ADD CONSTRAINT "DeliveryLocation_deliveryJobId_fkey" FOREIGN KEY ("deliveryJobId") REFERENCES "DeliveryJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryJobSnapshot" ADD CONSTRAINT "DeliveryJobSnapshot_deliveryJobId_fkey" FOREIGN KEY ("deliveryJobId") REFERENCES "DeliveryJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryJobSnapshotItem" ADD CONSTRAINT "DeliveryJobSnapshotItem_deliveryJobSnapshotId_fkey" FOREIGN KEY ("deliveryJobSnapshotId") REFERENCES "DeliveryJobSnapshot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryJobContractTerms" ADD CONSTRAINT "DeliveryJobContractTerms_deliveryJobId_fkey" FOREIGN KEY ("deliveryJobId") REFERENCES "DeliveryJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryJobSignatures" ADD CONSTRAINT "DeliveryJobSignatures_deliveryJobId_fkey" FOREIGN KEY ("deliveryJobId") REFERENCES "DeliveryJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryJobApplicant" ADD CONSTRAINT "DeliveryJobApplicant_deliveryJobId_fkey" FOREIGN KEY ("deliveryJobId") REFERENCES "DeliveryJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryJobApplicant" ADD CONSTRAINT "DeliveryJobApplicant_subOrderId_fkey" FOREIGN KEY ("subOrderId") REFERENCES "SubOrder"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryJobApplicant" ADD CONSTRAINT "DeliveryJobApplicant_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryJobTrackingLog" ADD CONSTRAINT "DeliveryJobTrackingLog_deliveryJobId_fkey" FOREIGN KEY ("deliveryJobId") REFERENCES "DeliveryJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "DeliveryJob"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConversationParticipant" ADD CONSTRAINT "ConversationParticipant_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConversationParticipant" ADD CONSTRAINT "ConversationParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_replyToId_fkey" FOREIGN KEY ("replyToId") REFERENCES "Message"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MessageAttachment" ADD CONSTRAINT "MessageAttachment_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MessageReaction" ADD CONSTRAINT "MessageReaction_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MessageReaction" ADD CONSTRAINT "MessageReaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MessageReadBy" ADD CONSTRAINT "MessageReadBy_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MessageReadBy" ADD CONSTRAINT "MessageReadBy_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MessageDeletedFor" ADD CONSTRAINT "MessageDeletedFor_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MessageDeletedFor" ADD CONSTRAINT "MessageDeletedFor_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PremiumPlan" ADD CONSTRAINT "PremiumPlan_configId_fkey" FOREIGN KEY ("configId") REFERENCES "PlatformConfig"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PremiumPlanFeature" ADD CONSTRAINT "PremiumPlanFeature_premiumPlanId_fkey" FOREIGN KEY ("premiumPlanId") REFERENCES "PremiumPlan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Feedback" ADD CONSTRAINT "Feedback_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Feedback" ADD CONSTRAINT "Feedback_fromUserId_fkey" FOREIGN KEY ("fromUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Feedback" ADD CONSTRAINT "Feedback_toUserId_fkey" FOREIGN KEY ("toUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductReview" ADD CONSTRAINT "ProductReview_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Address" ADD CONSTRAINT "Address_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
