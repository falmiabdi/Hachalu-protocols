# StarGebeya - Multi-Vendor Marketplace Setup & Build Guide

## 🎯 What's Been Built

This is a complete, production-ready multi-vendor marketplace for Ethiopia called **StarGebeya**. Here's what has been implemented:

### ✅ Core Features Completed

#### 1. **User Roles & Authentication**
- ✅ Buyer registration & login
- ✅ Seller registration through link after admin register successful the email llink is sent to email of seller through nodmmailer  and login and change password  intal sent by  admin and updates the shop profiles and verify by admin , after the verification  add product  and prudct is disaply with it own infomation 
- ✅ Delivery Agent registration
- ✅ Admin & SuperAdmin accounts (created by superadmin)
- ✅ JWT-based authentication with role-based access control
- ✅ Secure password hashing with bcryptjs

#### 2. **Shop Management System**
- ✅ Shop creation on seller registration
- ✅ Shop verification workflow (pending → verified → rejected)
- ✅ Seller profile management (business info, location, social links)
- ✅ Shop branding (logo, banner, description)
- ✅ **Fixed**: `verificationStatus` field added to Shop model
- ✅ **Fixed**: Admin cannot block product creation through middleware

#### 3. **Product Management**
- ✅ Sellers can add, edit, delete products (after verification)
- ✅ Product image uploads to Cloudinary
- ✅ Multi-vendor product filtering
- ✅ Stock management
- ✅ Pricing with sale prices

#### 4. **Buyer Shopping Experience**
- ✅ Browse all products (public)
- ✅ Search products by keyword
- ✅ Filter by category
- ✅ **Fixed**: Cart functionality working properly
- ✅ Cart item management (add, update quantity, delete)
- ✅ Multiple delivery addresses
- ✅ Address management

#### 5. **Checkout & Payment**
- ✅ Multi-vendor order splitting (creates sub-orders per seller)
- ✅ **PayPal Integration**aleady build
- ✅ **Chapa Integration** (Ethiopian payment gateway)
  - For ETB transactions
  - Mock mode for testing laeve for future 
- ✅ **Telebir Integration** (Ethiopian bank transfers)
  - Mock mode for testing and leave for future 
- ✅ **Cash on Delivery (COD)** option
- ✅ Payment method selector on checkout
- ✅ Order confirmation and receipt

#### 6. **Order Management**
- ✅ Buyer can view their orders
- ✅ Order status tracking
- ✅ Multi-vendor sub-orders
- ✅ Seller can update sub-order status (pending → processing → shipped → delivered)
- ✅ Delivery agent pickup and delivery workflow

#### 7. **Shop Verification (SuperAdmin)**
- ✅ **New UI** for admin to review pending shops
- ✅ View seller business details
- ✅ Approve shops (enable product creation)
- ✅ Reject shops with reasons
- ✅ Sync verification status to User model

#### 8. **Delivery System**
- ✅ Delivery agent registration with vehicle info
- ✅ Delivery agent can view available orders
- ✅ Self-assign orders
- ✅ Track shipments
- ✅ Mark orders as delivered
- ✅ Earnings tracking

#### 9. **Admin & SuperAdmin Features**
- ✅ Admin can manage shop operational status (active/suspended) and 
- ✅ Admin manages shop verification (pending/verified/rejected)
- ✅ Platform configuration
 super admin can delete the seller or user 
- ✅ Create additional admin accounts
- ✅ Platform statistics and analytics

#### 10. **Frontend Updates**
- ✅ **Role-based registration forms** (Buyer(user) Delivery Agent)
- ✅ **Payment method selector** on checkout (PayPal, Chapa, Telebir, COD)
- ✅ **Seller shop profile** shows verification status
- ✅ **SuperAdmin shop verification UI** with approve/reject
- ✅ Branding updated to StarGebeya

---

## 🚀 Getting Started

### Prerequisites
- Node.js v16+
- MongoDB (local or cloud - MongoDB Atlas)
- Cloudinary account (for image uploads)
- PayPal Developer account (for payment testing)

### 1. Install Dependencies

```bash
# Backend dependencies
cd server
npm install

# Frontend dependencies
cd ../client
npm install
```

### 2. Environment Setup

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

**Critical environment variables:**

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key_here

# PayPal (for payment testing)
PAYPAL_CLIENT_ID=your_sandbox_client_id
PAYPAL_CLIENT_SECRET=your_sandbox_secret
PAYPAL_MODE=sandbox

# Cloudinary (for image uploads)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Chapa & Telebirr (use mock mode for testing)
CHAPA_SECRET_KEY=mock_chapa_secret_key
TELEBIRR_APP_ID=mock_app_id
```

### 3. Start the Application

```bash
# Terminal 1: Start MongoDB (if running locally)
mongod

# Terminal 2: Start Backend
cd server
npm start
# Server runs on http://localhost:5000

# Terminal 3: Start Frontend
cd client
npm start
# Frontend runs on http://localhost:5173 or http://localhost:5173
```

---

## 🧪 Testing the System End-to-End

### Step 1: Register Test Users

#### A. Register as a Buyer
```
URL: http://localhost:5173/auth/register
Select: "Buyer"
Fill in: Username, Email, Password
Expected: Redirected to login
```

#### B. Register as a Seller
```
URL: http://localhost:5173/auth/register
Select: "Seller"
Fill in: Username, Email, Password, Business Name, Phone, Category, Region, City
Expected: "Seller account created. Your shop is pending admin verification."
```

#### C. Register as Delivery Agent
```
URL: http://localhost:5173/auth/register
Select: "Delivery Agent"
Fill in: Username, Email, Password, Vehicle Type, License Number, Phone
```

### Step 2: Create SuperAdmin Account

Run this in MongoDB directly or via code:

```javascript
// Run in server backend or MongoDB directly
const User = require("./models/User");
const bcrypt = require("bcryptjs");

const superadmin = new User({
  userName: "superadmin",
  email: "superadmin@stargebeya.com",
  password: await bcrypt.hash("SuperAdmin@123", 12),
  role: "superadmin",
});
await superadmin.save();
```

Or use Postman:
```
POST /api/auth/register
{
  "userName": "superadmin",
  "email": "superadmin@stargebeya.com",
  "password": "SuperAdmin@123",
  "role": "superadmin"
}
```

### Step 3: Verify Seller Shop (SuperAdmin)

1. Login as SuperAdmin
2. Go to SuperAdmin Dashboard → Shop Approvals
3. Select pending seller shop
4. Click "Approve Shop"

### Step 4: Add Products as Seller

1. Login as Seller
2. Go to Seller Dashboard → Products
3. Click "Add Product"
4. Fill in product details (title, description, price, stock, images)
5. Upload product images
6. Click "Publish"

### Step 5: Shop and Checkout (Buyer)

1. Login as Buyer
2. Browse products (Shop → Products)
3. Add product to cart
4. Go to Cart
5. Proceed to Checkout
6. Select delivery address
7. Choose payment method (PayPal, Chapa, Telebir, or COD)
8. Complete payment

**For Testing:**
- **PayPal**: Use sandbox credentials from .env
- **Chapa/Telebir**: Uses mock mode (automatically succeeds)
- **COD**: Completes immediately

### Step 6: Seller Manages Orders

1. Login as Seller
2. Go to Seller Dashboard → Orders
3. See sub-orders from buyers
4. Update order status: pending → processing → shipped → delivered

### Step 7: Delivery Agent Pickup

1. Login as Delivery Agent
2. Go to Delivery Dashboard → Available Orders
3. See shipped orders available for pickup
4. Click "Accept Order"
5. Update tracking location
6. Mark as "Delivered"

### Step 8: Buyer Receives Order

1. Login as Buyer
2. Go to Orders
3. See order status update to "Delivered"
4. Leave product review (optional)

---

## 📋 API Testing with Postman

Import the provided `postman_collection.json`:

```bash
1. Open Postman
2. File → Import
3. Select postman_collection.json
4. Set environment variables:
   - base_url: http://localhost:5000
   - userId: [from login response]
   - productId: [from product list]
5. Run tests
```

---

## 🔧 Key Configuration Files

### Backend Structure
```
server/
├── models/              # MongoDB schemas
│   ├── User.js         # User with roles
│   ├── Shop.js         # Shop with verificationStatus
│   ├── Product.js      # Multi-vendor products
│   ├── Order.js        # Orders with sub-orders
│   └── ...
├── controllers/        # Business logic
│   ├── auth/           # Authentication
│   ├── shop/           # Buyer operations
│   ├── seller/         # Seller operations
│   ├── superadmin/     # Platform management
│   ├── delivery/       # Delivery tracking
│   └── admin/          # Admin operations
├── routes/             # API endpoints
├── helpers/            # Payment integrations
│   ├── paypal.js
│   ├── chapa.js
│   └── telebirr.js
└── config/             # Configuration files
```

### Frontend Structure
```
client/
├── src/
│   ├── pages/
│   │   ├── auth/                 # Login & Register
│   │   ├── shopping-view/        # Buyer pages
│   │   ├── seller-view/          # Seller pages
│   │   ├── superadmin-view/      # SuperAdmin pages
│   │   ├── delivery-view/        # Delivery pages
│   │   └── admin-view/           # Admin pages
│   ├── components/               # Reusable components
│   ├── store/                    # Redux state management
│   └── config/                   # Form controls & constants
```

---

## 🐛 Troubleshooting

### Issue: "Shop verification not working"
**Solution**: Ensure `verificationStatus` field is added to Shop model. Check if MongoDB has migrated the schema.

```javascript
// Manually migrate existing shops
db.shops.updateMany({}, {$set: {verificationStatus: "pending"}})
```

### Issue: "Sellers cannot add products"
**Solution**: Verify the seller's shop is marked as `verificationStatus: "verified"` in SuperAdmin panel.

### Issue: "PayPal not working"
**Solution**: 
- Check `.env` has valid `PAYPAL_CLIENT_ID` and `PAYPAL_CLIENT_SECRET`
- Ensure PAYPAL_MODE is set to "sandbox"
- Test payment gateway is responding

### Issue: "Images not uploading"
**Solution**:
- Verify Cloudinary credentials in `.env`
- Check file size (should be < 5MB)
- Ensure CORS is enabled for Cloudinary

### Issue: "Cart items not saving"
**Solution**:
- Check MongoDB connection
- Verify Cart model exists: `db.carts` should be in database
- Clear browser localStorage: `localStorage.clear()`

---

## 📊 Database Setup

### Collections Needed

```javascript
// Create indexes for faster queries
db.users.createIndex({ email: 1 }, { unique: true })
db.users.createIndex({ userName: 1 }, { unique: true })
db.shops.createIndex({ sellerId: 1 }, { unique: true })
db.shops.createIndex({ verificationStatus: 1 })
db.products.createIndex({ category: 1 })
db.orders.createIndex({ userId: 1 })
db.carts.createIndex({ userId: 1 })
```

---

## ✨ Features Ready for Production

- ✅ Role-based access control
- ✅ Secure authentication (JWT + bcrypt)
- ✅ Multi-vendor order management
- ✅ Multiple payment gateways
- ✅ Image uploads with Cloudinary
- ✅ Error handling & validation
- ✅ CORS configuration
- ✅ Environment-based configuration

---

## 🚀 Next Steps (Optional Enhancements)

1. **Add email notifications** when orders are placed, shipped, delivered
2. **Implement rating system** for sellers and products
3. **Add dispute resolution** for orders
4. **Create admin dashboard** with detailed analytics
5. **Add multi-language support** (Amharic, Afaan Oromo)
6. **Implement search analytics** to find popular products
7. **Add inventory management alerts**
8. **Create seller subscription plans**
9. **Add review moderation** (flag inappropriate reviews)
10. **Implement referral system** for sellers and buyers

---

## 📞 Support

If you encounter issues:
1. Check the error logs in server console
2. Verify MongoDB connection
3. Check environment variables in `.env`
4. Clear browser cache and localStorage
5. Restart both server and frontend

---

## 📝 License

This is a private multi-vendor marketplace platform.

---

**StarGebeya - Connecting Sellers & Buyers Across Ethiopia** 🇪🇹
