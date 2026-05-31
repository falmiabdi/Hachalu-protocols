# QUICK START TESTING GUIDE

## 1. SETUP YOUR ENVIRONMENT

### Variables to Save
After each login/register, save these to Postman/Thunder Client variables:
- `{{userId}}` - From login response: `user.id`
- `{{productId}}` - From product list
- `{{orderId}}` - From order creation
- `{{shopId}}` - From seller dashboard
- `JWT token` - From login cookie

---

## 2. MINIMAL TEST PATH (15 minutes)

### Step 1: Register Buyer
```
POST /api/auth/register
{
  "userName": "testbuyer",
  "email": "buyer@test.com",
  "password": "Test@123456",
  "role": "user"
}
```
✅ Expected: `{ success: true, message: "User registered..." }`

### Step 2: Login
```
POST /api/auth/login
{
  "email": "buyer@test.com",
  "password": "Test@123456"
}
```
✅ Expected: JWT cookie + `{ success: true, user: { id, role: "user" } }`

**Save userId from response**

### Step 3: Browse Products
```
GET /api/shop/products/get
```
✅ Expected: Array of products with `_id`, `title`, `price`, `category`

**Save first product _id as {{productId}}**

### Step 4: Add to Cart
```
POST /api/shop/cart/add
{
  "userId": "{{userId}}",
  "productId": "{{productId}}",
  "quantity": 1
}
```
✅ Expected: `{ success: true, data: {...} }`

### Step 5: Create Address
```
POST /api/shop/address/add
{
  "userId": "{{userId}}",
  "addressLabel": "Home",
  "address": "123 Main Street",
  "city": "New York",
  "postalCode": "10001",
  "phone": "+1234567890"
}
```
✅ Expected: `{ success: true, data: {...} }`

### Step 6: Create Order
```
POST /api/shop/order/create
{
  "userId": "{{userId}}",
  "cartItems": [{"productId": "{{productId}}", "quantity": 1}],
  "addressInfo": {...},
  "totalAmount": 99.99
}
```
✅ Expected: `{ success: true, data: { orderId, approvalUrl } }`

---

## 3. SELLER FLOW TEST

### Step 1: Register Seller
```
POST /api/auth/register
{
  "userName": "testseller",
  "email": "seller@test.com",
  "password": "Test@123456",
  "role": "seller",
  "businessName": "Tech Hub",
  "phone": "1234567890",
  "location": "New York",
  "sellerCategory": "electronics"
}
```

### Step 2: Login as Seller
```
POST /api/auth/login
{
  "email": "seller@test.com",
  "password": "Test@123456"
}
```

### Step 3: Update Shop Profile (Before Verification)
```
PUT /api/seller/shop
{
  "businessName": "Premium Tech Hub",
  "description": "Selling premium electronics",
  "phone": "1234567890",
  "location": "Manhattan, NY"
}
```

### Step 4: Try Adding Product (Should Fail)
```
POST /api/seller/products
{
  "title": "Laptop",
  "description": "High-end gaming laptop",
  "category": "electronics",
  "price": 1299.99,
  "salePrice": 999.99,
  "totalStock": 10,
  "images": ["https://example.com/laptop.jpg"]
}
```
❌ Expected: `{ success: false, message: "Shop not verified..." }`

**NEED SUPERADMIN TO VERIFY FIRST**

---

## 4. SUPERADMIN VERIFICATION FLOW

### Step 1: Register Superadmin
```
POST /api/auth/register
{
  "userName": "superadmin",
  "email": "admin@test.com",
  "password": "Test@123456",
  "role": "superadmin"
}
```

### Step 2: Login as Superadmin
```
POST /api/auth/login
{
  "email": "admin@test.com",
  "password": "Test@123456"
}
```

### Step 3: View Pending Shops
```
GET /api/superadmin/shops?status=pending
```
✅ Expected: Array of unverified seller shops

### Step 4: Approve Seller Shop
```
PUT /api/superadmin/shops/{{shopId}}/review
{
  "status": "verified",
  "approvalNotes": "Shop profile looks good"
}
```
✅ Expected: `{ success: true, message: "Shop verified" }`

---

## 5. DELIVERY AGENT FLOW

### Step 1: Register Delivery Agent
```
POST /api/auth/register
{
  "userName": "deliveryagent",
  "email": "delivery@test.com",
  "password": "Test@123456",
  "role": "delivery_agent",
  "vehicleType": "car",
  "licenseNumber": "DL123456"
}
```

### Step 2: Check Available Orders
```
GET /api/delivery/available
```
✅ Expected: Array of shipped orders ready for pickup

### Step 3: Self-Assign Order
```
POST /api/delivery/assign
{
  "orderId": "{{orderId}}",
  "subOrderId": "{{subOrderId}}"
}
```
✅ Expected: Order status changes to `in_transit`

### Step 4: Update Tracking
```
PUT /api/delivery/tracking
{
  "orderId": "{{orderId}}",
  "subOrderId": "{{subOrderId}}",
  "status": "in_transit",
  "currentLocation": "40.7128,-74.0060"
}
```

### Step 5: Mark as Delivered
```
PUT /api/delivery/tracking
{
  "orderId": "{{orderId}}",
  "subOrderId": "{{subOrderId}}",
  "status": "delivered"
}
```
✅ Expected: Order released from escrow, payment sent to seller

---

## 6. ERROR SCENARIOS TO TEST

| Scenario | Expected Error |
|----------|----------------|
| Add to cart without JWT | `401 Unauthorized` |
| Create seller with existing email | `400 Email already exists` |
| Add product as unverified seller | `403 Forbidden - Shop not verified` |
| Delete another user's address | `403 Forbidden` |
| Invalid product ID in order | `400 Product not found` |
| Negative quantity in cart | `400 Invalid quantity` |
| Missing required fields | `400 Missing fields` |
| Expired/invalid JWT | `401 Token expired` |

---

## 7. POSTMAN SETUP INSTRUCTIONS

1. **Import Collection**
   - Open Postman → Import → Select `postman_collection.json`

2. **Configure Variables**
   - Go to "MERN E-Commerce API" collection
   - Click "Variables" tab
   - Set `base_url` to `http://localhost:5000`

3. **Run Login Request**
   - Execute `/api/auth/login` request
   - Extract `userId` from response
   - Update collection variable `{{userId}}`

4. **Use Pre-Request Scripts** (for automation)
   ```javascript
   // Extract userId from login response
   const response = pm.response.json();
   if (response.user?.id) {
     pm.environment.set("userId", response.user.id);
   }
   ```

---

## 8. TESTING CHECKLIST PRIORITY

**Phase 1 (Critical)**
- [ ] Register → Login → Check Auth
- [ ] Browse Products (GET /api/shop/products/get)
- [ ] Add to Cart → Get Cart
- [ ] Add Address

**Phase 2 (Core)**
- [ ] Create Order → Capture Payment
- [ ] View My Orders
- [ ] Add Review → Get Reviews

**Phase 3 (Multi-Vendor)**
- [ ] Register Seller → Login
- [ ] Update Shop Profile
- [ ] Get Superadmin → Verify Shop
- [ ] Add Product → List Products → Edit/Delete

**Phase 4 (Delivery)**
- [ ] Register Delivery Agent
- [ ] Get Available Orders
- [ ] Assign Order → Update Tracking

**Phase 5 (Edge Cases)**
- [ ] Authorization checks
- [ ] Input validation
- [ ] Error handling

---

## 9. RESPONSE FORMAT EXAMPLES

### Success Response
```json
{
  "success": true,
  "message": "Action completed successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "title": "Product Name",
    ...
  }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error description",
  "error": "error_code"
}
```

### Login Response
```json
{
  "success": true,
  "message": "Login successful!",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "email": "user@example.com",
    "role": "user",
    "userName": "johndoe"
  }
}
```

---

## 10. USEFUL CURL COMMANDS

### Register
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "userName": "testuser",
    "email": "test@example.com",
    "password": "Test@123456",
    "role": "user"
  }'
```

### Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{
    "email": "test@example.com",
    "password": "Test@123456"
  }'
```

### Get Products
```bash
curl http://localhost:5000/api/shop/products/get
```

### With JWT Cookie
```bash
curl http://localhost:5000/api/shop/cart/get/USER_ID \
  -b cookies.txt
```

---

## 11. PERFORMANCE BASELINE

Expected response times (on healthy system):
- GET endpoints: < 200ms
- POST endpoints: < 500ms
- Payment capture: < 3 seconds
- Search: < 1 second

---

## 12. COMMON ISSUES & FIXES

| Issue | Solution |
|-------|----------|
| 403 Forbidden on seller endpoints | Verify seller role and shop status |
| 404 Product not found | Check productId is correct ObjectId format |
| Cart items empty | Ensure userId in URL matches logged-in user |
| Payment capture fails | Verify order status is still pending |
| "Shop not verified" error | Superadmin must approve shop first |
| CORS error | Check allowed origins in server.js |
| Token expired | Login again to refresh JWT |
