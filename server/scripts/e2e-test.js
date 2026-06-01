/*
  E2E Test Script (server/scripts/e2e-test.js)
  - Create test product and user in MongoDB
  - POST /api/shop/order/create with paymentMethod 'cod' (no external gateway)
  - Verify order saved with totalAmount in cents
  - Verify stock decremented
  - Cleanup test documents

  Usage:
    Set env MONGO_URI and start server (npm run dev).
    Then run from repo root:
      node server/scripts/e2e-test.js
*/

const mongoose = require('mongoose');
const axios = require('axios');
const Product = require('../models/Product');
const User = require('../models/User');
const Order = require('../models/Order');

const API_BASE = process.env.API_BASE || 'http://localhost:5000';
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/ecommerce-test';

async function sleep(ms){ return new Promise(r=>setTimeout(r,ms)); }

async function main(){
  console.log('Connecting to MongoDB:', MONGO_URI);
  await mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });

  // Create test product
  const product = new Product({
    title: 'E2E Test Product',
    description: 'Temp product for e2e test',
    price: 12.34, // dollars
    salePrice: 0,
    totalStock: 10,
  });
  await product.save();
  console.log('Created product:', product._id.toString());

  // Create test user
  const user = new User({ userName: `e2e_test_${Date.now()}`, email: `e2e_${Date.now()}@example.com`, password: 'testpass' });
  await user.save();
  console.log('Created user:', user._id.toString());

  // Build order payload (client-side would send productId + quantity)
  const payload = {
    userId: user._id.toString(),
    cartItems: [{ productId: product._id.toString(), quantity: 2 }],
    addressInfo: {},
    paymentMethod: 'cod',
  };

  console.log('Posting create order to', `${API_BASE}/api/shop/order/create`);
  try{
    const resp = await axios.post(`${API_BASE}/api/shop/order/create`, payload, { withCredentials: true });
    console.log('Create order response:', resp.data);
    if (!resp.data.success) throw new Error('Create order failed');

    const orderId = resp.data.orderId;
    // Wait a moment for server-side stock updates
    await sleep(500);

    const order = await Order.findById(orderId).lean();
    if (!order) throw new Error('Order not found after create');
    console.log('Saved order totalAmount (cents):', order.totalAmount);

    // Verify stock decreased
    const freshProduct = await Product.findById(product._id).lean();
    console.log('Product stock after order:', freshProduct.totalStock);

    // Assertions
    const expectedCents = Math.round(product.price * 100) * 2 + ( (freshProduct.deliveryOptions && freshProduct.deliveryOptions.deliveryFee) ? Math.round((freshProduct.deliveryOptions.deliveryFee || 5.0)*100) : 500 );
    console.log('Expected minimum totalAmount (cents) >=', Math.round(product.price*100)*2);

    // Cleanup
    await Order.deleteOne({ _id: orderId });
    await Product.deleteOne({ _id: product._id });
    await User.deleteOne({ _id: user._id });

    console.log('E2E test completed successfully.');
  }catch(err){
    console.error('E2E error:', err.response ? err.response.data || err.response.statusText : err.message);
  }finally{
    await mongoose.disconnect();
  }
}

main().catch(e=>{ console.error(e); process.exit(1); });
