# MERN E-Commerce Endpoints Breakdown

## 1. AUTH ENDPOINTS (`/api/auth`)
| Method | Endpoint | Purpose | Auth Required |
|--------|----------|---------|----------------|
| POST | `/register` | Register user (buyer/seller/delivery) | No |
| POST | `/login` | Login user | No |
| POST | `/logout` | Logout user | Yes |
| GET | `/check-auth` | Validate JWT session | Yes |

---

## 2. BUYER/SHOP ENDPOINTS

### 2.1 Products (`/api/shop/products`)
| Method | Endpoint | Purpose | Auth Required |
|--------|----------|---------|----------------|
| GET | `/get` | Get all products (with filters) | No |
| GET | `/get/:id` | Get product details | No |

### 2.2 Cart (`/api/shop/cart`)
| Method | Endpoint | Purpose | Auth Required |
|--------|----------|---------|----------------|
| POST | `/add` | Add product to cart | Yes |
| GET | `/get/:userId` | Fetch cart items | Yes |
| PUT | `/update-cart` | Update cart item quantity | Yes |
| DELETE | `/:userId/:productId` | Remove item from cart | Yes |

### 2.3 Address (`/api/shop/address`)
| Method | Endpoint | Purpose | Auth Required |
|--------|----------|---------|----------------|
| POST | `/add` | Add delivery address | Yes |
| GET | `/get/:userId` | Get all addresses | Yes |
| PUT | `/update/:userId/:addressId` | Edit address | Yes |
| DELETE | `/delete/:userId/:addressId` | Delete address | Yes |

### 2.4 Orders (`/api/shop/order`)
| Method | Endpoint | Purpose | Auth Required |
|--------|----------|---------|----------------|
| POST | `/create` | Create order | Yes |
| POST | `/capture` | Capture payment | Yes |
| GET | `/list/:userId` | Get user's orders | Yes |
| GET | `/details/:id` | Get order details | Yes |

### 2.5 Reviews (`/api/shop/review`)
| Method | Endpoint | Purpose | Auth Required |
|--------|----------|---------|----------------|
| POST | `/add` | Add product review | Yes |
| GET | `/:productId` | Get product reviews | No |

### 2.6 Search (`/api/shop/search`)
| Method | Endpoint | Purpose | Auth Required |
|--------|----------|---------|----------------|
| GET | `/:keyword` | Search products | No |

---

## 3. ADMIN ENDPOINTS

### 3.1 Products Management (`/api/admin/products`)
| Method | Endpoint | Purpose | Auth Required |
|--------|----------|---------|----------------|
| POST | `/upload-image` | Upload product image | Yes |
| POST | `/add` | Create product | Yes |
| GET | `/get` | Get all products | Yes |
| PUT | `/edit/:id` | Edit product | Yes |
| DELETE | `/delete/:id` | Delete product | Yes |

### 3.2 Orders Management (`/api/admin/orders`)
| Method | Endpoint | Purpose | Auth Required |
|--------|----------|---------|----------------|
| GET | `/get` | Get all user orders | Yes |
| GET | `/details/:id` | Get order details | Yes |
| PUT | `/update/:id` | Update order status | Yes |

### 3.3 Shops Management (`/api/admin/shops`)
| Method | Endpoint | Purpose | Auth Required |
|--------|----------|---------|----------------|
| GET | `/shops` | Get all shops | Yes |
| PUT | `/shops/:shopId/status` | Update shop status | Yes |

---

## 4. SELLER ENDPOINTS (`/api/seller`) - All Protected

### 4.1 Shop Profile
| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/shop` | Get seller's shop profile |
| PUT | `/shop` | Update shop profile |
| POST | `/shop/upload-image` | Upload shop logo/banner |

### 4.2 Dashboard & Analytics
| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/dashboard` | Get seller dashboard metrics |

### 4.3 Orders Management
| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/orders` | List seller's orders |
| PUT | `/orders/:orderId/sub/:subOrderId/status` | Update sub-order status |

### 4.4 Product Management
| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/products/upload-image` | Upload product image |
| GET | `/products` | Get seller's products |
| POST | `/products` | Add new product |
| PUT | `/products/:id` | Edit product |
| DELETE | `/products/:id` | Delete product |

---

## 5. SUPERADMIN ENDPOINTS (`/api/superadmin`) - Superadmin Only

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/stats` | Get platform statistics |
| GET | `/shops` | Get pending shops for review |
| PUT | `/shops/:shopId/review` | Approve/reject shop |
| GET | `/admins` | Get all admins |
| POST | `/admins` | Create new admin |
| GET | `/config` | Get platform config |
| PUT | `/config` | Update platform config |

---

## 6. DELIVERY AGENT ENDPOINTS (`/api/delivery`) - Delivery Agent Only

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/available` | Get available orders to accept |
| POST | `/assign` | Self-assign order |
| GET | `/my-orders` | Get active deliveries |
| PUT | `/tracking` | Update delivery tracking |
| GET | `/earnings` | Get delivery earnings |

---

## 7. COMMON ENDPOINTS (`/api/common/feature`)

| Method | Endpoint | Purpose | Auth Required |
|--------|----------|---------|----------------|
| POST | `/add` | Add feature image | Yes |
| GET | `/get` | Get feature images | No |
| DELETE | `/delete/:id` | Delete feature image | Yes |

---

## USER ROLES & PERMISSIONS
- **user** (buyer) - Can shop, order, review
- **seller** - Can manage products and orders
- **admin** - Can manage all products and orders
- **superadmin** - Can manage platform, admins, verify sellers
- **delivery_agent** - Can manage deliveries

## TYPICAL END-TO-END FLOW
1. Register → Login (get JWT)
2. Browse Products (public)
3. Add to Cart
4. Add Address
5. Create Order
6. Capture Payment
7. Seller accepts/processes order
8. Delivery agent picks up & delivers
9. Update order status
10. Leave review
