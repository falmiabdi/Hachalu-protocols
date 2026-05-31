# END-TO-END TESTING CHECKLIST

## SETUP
- [ ] Server running on `http://localhost:5000`
- [ ] Client running on `http://localhost:3000`
- [ ] MongoDB connected
- [ ] Cloudinary configured

---

## 1. AUTHENTICATION TESTS

### Register Tests
- [ ] Register buyer (role: user)
  ```
  POST /api/auth/register
  Body: { userName, email, password, role: 'user' }
  ```
- [ ] Register seller
  ```
  POST /api/auth/register
  Body: { userName, email, password, role: 'seller', businessName, phone, location, sellerCategory }
  ```
- [ ] Register delivery agent
  ```
  POST /api/auth/register
  Body: { userName, email, password, role: 'delivery_agent', vehicleType, licenseNumber }
  ```
- [ ] Register with missing fields (should fail)
- [ ] Register with existing email (should fail)

### Login Tests
- [ ] Login with valid credentials → should return JWT & user role
- [ ] Login with wrong password → should fail
- [ ] Login with non-existent email → should fail

### Auth Check Tests
- [ ] Check auth with valid JWT → should return user
- [ ] Check auth without JWT → should fail
- [ ] Check auth with expired JWT → should fail

### Logout Tests
- [ ] Logout clears JWT cookie

---

## 2. BUYER/SHOPPER FLOW

### Browse Products
- [ ] GET `/api/shop/products/get` → Returns all products
- [ ] GET `/api/shop/products/get/:id` → Returns product details
- [ ] Test filters (category, price range, search)
- [ ] Test pagination

### Cart Operations
- [ ] Add product to cart
  ```
  POST /api/shop/cart/add
  Body: { userId, productId, quantity }
  ```
- [ ] GET `/api/shop/cart/get/:userId` → View cart
- [ ] Update cart quantity
  ```
  PUT /api/shop/cart/update-cart
  Body: { cartItemId, quantity }
  ```
- [ ] Delete from cart
  ```
  DELETE /api/shop/cart/:userId/:productId
  ```

### Address Management
- [ ] Add address
  ```
  POST /api/shop/address/add
  Body: { userId, name, street, city, state, zip, phone }
  ```
- [ ] GET `/api/shop/address/get/:userId` → View addresses
- [ ] Update address
  ```
  PUT /api/shop/address/update/:userId/:addressId
  ```
- [ ] Delete address
  ```
  DELETE /api/shop/address/delete/:userId/:addressId
  ```

### Order Creation & Payment
- [ ] Create order from cart
  ```
  POST /api/shop/order/create
  Body: { userId, items, cartItems, addressInfo, totalAmount }
  ```
- [ ] Capture payment
  ```
  POST /api/shop/order/capture
  Body: { paymentId, payerId, orderId }
  ```
- [ ] GET `/api/shop/order/list/:userId` → View my orders
- [ ] GET `/api/shop/order/details/:id` → View order details

### Product Reviews
- [ ] Add review
  ```
  POST /api/shop/review/add
  Body: { productId, userId, reviewValue, reviewTitle, reviewMessage }
  ```
- [ ] GET `/api/shop/review/:productId` → View reviews

### Search
- [ ] GET `/api/shop/search/:keyword` → Search products

---

## 3. SELLER FLOW

### Setup Seller Profile (Before Verification)
- [ ] GET `/api/seller/shop` → View shop profile
- [ ] PUT `/api/seller/shop` → Update shop details
  ```
  Body: { businessName, description, phone, location, category }
  ```
- [ ] Upload shop image
  ```
  POST /api/seller/shop/upload-image
  Form: my_file (image)
  ```

### Dashboard (After Verification)
- [ ] GET `/api/seller/dashboard` → View metrics
- [ ] GET `/api/seller/orders` → List orders (with pagination/filters)

### Product Management (After Verification)
- [ ] Upload product image
  ```
  POST /api/seller/products/upload-image
  Form: my_file (image)
  ```
- [ ] Add product
  ```
  POST /api/seller/products
  Body: { title, description, category, price, salePrice, totalStock, images[] }
  ```
- [ ] GET `/api/seller/products` → List seller's products
- [ ] Edit product
  ```
  PUT /api/seller/products/:id
  Body: { updated fields }
  ```
- [ ] Delete product
  ```
  DELETE /api/seller/products/:id
  ```

### Order Management
- [ ] Update sub-order status
  ```
  PUT /api/seller/orders/:orderId/sub/:subOrderId/status
  Body: { status: 'pending|processing|shipped|delivered|cancelled' }
  ```

---

## 4. SUPERADMIN FLOW

### Platform Dashboard
- [ ] GET `/api/superadmin/stats` → View platform metrics

### Shop Verification Queue
- [ ] GET `/api/superadmin/shops?status=pending` → View pending shops
- [ ] Approve shop
  ```
  PUT /api/superadmin/shops/:shopId/review
  Body: { status: 'verified' }
  ```
- [ ] Reject shop
  ```
  PUT /api/superadmin/shops/:shopId/review
  Body: { status: 'rejected', rejectionReason: '...' }
  ```

### Admin Management
- [ ] GET `/api/superadmin/admins` → List admins
- [ ] Create admin
  ```
  POST /api/superadmin/admins
  Body: { userName, email, password }
  ```

### Platform Configuration
- [ ] GET `/api/superadmin/config` → Get platform settings
- [ ] PUT `/api/superadmin/config` → Update platform settings

---

## 5. DELIVERY AGENT FLOW

### Browse Available Orders
- [ ] GET `/api/delivery/available?page=1&limit=20` → View orders to accept

### Accept & Deliver
- [ ] Self-assign order
  ```
  POST /api/delivery/assign
  Body: { orderId, subOrderId }
  ```
- [ ] GET `/api/delivery/my-orders` → View active deliveries
- [ ] Update tracking
  ```
  PUT /api/delivery/tracking
  Body: { orderId, subOrderId, status: 'in_transit|delivered', currentLocation, note }
  ```

### Earnings
- [ ] GET `/api/delivery/earnings` → View delivery history & earnings

---

## 6. ADMIN ENDPOINTS

### Product Management
- [ ] POST `/api/admin/products/upload-image` → Upload image
- [ ] POST `/api/admin/products/add` → Create product
- [ ] GET `/api/admin/products/get` → List products
- [ ] PUT `/api/admin/products/edit/:id` → Edit product
- [ ] DELETE `/api/admin/products/delete/:id` → Delete product

### Order Management
- [ ] GET `/api/admin/orders/get` → View all orders
- [ ] GET `/api/admin/orders/details/:id` → View order details
- [ ] PUT `/api/admin/orders/update/:id` → Update order status

### Shop Management
- [ ] GET `/api/admin/shops` → View all shops
- [ ] PUT `/api/admin/shops/:shopId/status` → Update shop status

---

## 7. FEATURE IMAGES (COMMON)

- [ ] POST `/api/common/feature/add` → Add feature image
- [ ] GET `/api/common/feature/get` → Get feature images
- [ ] DELETE `/api/common/feature/delete/:id` → Delete feature image

---

## 8. INTEGRATION TESTS (Full End-to-End)

### Test Scenario 1: Buyer Purchase Flow
1. Register as buyer
2. Login
3. Browse products
4. Add 2-3 products to cart
5. Add delivery address
6. Create order
7. Capture payment
8. Verify order created
9. Leave product review
10. Logout

### Test Scenario 2: Seller Setup & Product Listing
1. Register as seller
2. Update shop profile
3. Try adding product (should fail - unverified)
4. (Superadmin verifies seller)
5. Add products
6. List products
7. Edit product
8. View dashboard

### Test Scenario 3: Complete Order Flow (Multi-Vendor)
1. Buyer creates order with products from 2 sellers
2. Both sellers can see their sub-orders in `/seller/orders`
3. Seller 1 updates status: pending → processing → shipped
4. Seller 2 updates status: pending → processing → shipped
5. Delivery agent picks up order
6. Delivery agent updates tracking to delivered
7. Order marked as delivered
8. Buyer can leave reviews for both sellers

### Test Scenario 4: Admin Controls
1. Login as admin
2. View all orders and shop metrics
3. Manage sellers (approve/reject)
4. Manage products
5. Update order statuses

---

## 9. ERROR HANDLING TESTS

- [ ] Try accessing seller endpoints without seller role
- [ ] Try accessing superadmin endpoints as seller
- [ ] Try deleting another user's address
- [ ] Try editing another seller's product
- [ ] Try assigning order as non-delivery agent
- [ ] Missing required fields in requests
- [ ] Invalid product IDs
- [ ] Expired JWT tokens

---

## 10. DATA VALIDATION TESTS

- [ ] Negative quantities in cart/order
- [ ] Invalid email format in registration
- [ ] Password too short
- [ ] Empty product fields
- [ ] Price validation
- [ ] Stock quantity validation

---

## TESTING TOOLS RECOMMENDED
- **Postman** - For API testing
- **Thunder Client** - VS Code extension
- **Jest** - Unit tests
- **Cypress/Selenium** - E2E browser tests
- **Newman** - Run Postman collections via CLI

---

## CRITICAL PATHS TO TEST FIRST
1. ✅ Auth (Register → Login → Check-Auth)
2. ✅ Browse Products (Public endpoint)
3. ✅ Cart Operations (Add/Update/Delete)
4. ✅ Checkout (Create Order → Capture Payment)
5. ✅ Seller Product Listing
6. ✅ Order Status Updates
